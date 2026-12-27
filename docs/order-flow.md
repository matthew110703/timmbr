# Timmbr Core Order Lifecycle & Activity Architecture

This document explains the end-to-end order lifecycle in `timmbr-core`, from customer checkout and payment confirmation to shop-floor acknowledgement, manufacturing milestones, customer communications, BullMQ email delivery, and two-tier order cancellation.

---

## 1. High-Level Architecture & Dual-Track Design

Timmbr operates on a **made-to-order furniture model**. Because furniture production spans multiple days and workshop stages, `timmbr-core` separates the **macro order state** (`Order.status`) from the **granular operational ledger** (`OrderActivity`).

1. **Macro Order State (`Order.status`)**: Uses the existing `OrderStatus` enum (`PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `RETURNED`) so storefront, billing, and analytics systems share a stable state machine.
2. **Operational & Communication Ledger (`OrderActivity`)**: Records every shop-floor milestone, status transition, acknowledgement, cancellation request, and customer message in a single chronological table with an explicit visibility boundary (`isCustomerVisible`).
3. **Notification Delivery Tracking (`OrderNotificationDelivery`)**: Tracks asynchronous email delivery (`PENDING`, `SENT`, `FAILED`) in a 1-to-1 relationship with customer-facing activities.

```mermaid
flowchart TB
  subgraph Storefront["Customer Storefront (Web)"]
    Checkout["POST /api/v1/orders\n(Creates PENDING Order)"]
    Webhook["Razorpay Webhook / Payment Verify\n(Transitions to CONFIRMED)"]
    CustomerTimeline["GET /api/v1/orders/:orderId/activities\n(Reads isCustomerVisible = true ONLY)"]
  end

  subgraph Companion["Staff Companion App & Admin Console"]
    Dashboard["GET /api/v1/admin/orders/dashboard-stats\n(4 Operational Queues)"]
    Ack["POST .../acknowledge\n(Sets acknowledgedAt + ORDER_ACKNOWLEDGED)"]
    StatusPatch["PATCH .../status\n(CONFIRMED -> PROCESSING -> SHIPPED -> DELIVERED)"]
    MfgMilestone["POST .../activities\n(MATERIAL_PREPARATION, MANUFACTURING_STARTED, QC)"]
    CustUpdate["POST .../customer-updates\n(Public Message + Optional Email)"]
    CancelFlow["POST .../cancel & .../cancel/approve\n(Two-Tier Cancellation Guard)"]
  end

  subgraph Core["timmbr-core Data & Async Layer"]
    OrderTable[("Order\n(status, acknowledgedAt)")]
    ActivityTable[("OrderActivity\n(eventType, isCustomerVisible, metadata)")]
    DeliveryTable[("OrderNotificationDelivery\n(status: PENDING | SENT | FAILED)")]
    BullQueue[["BullMQ: order-notification"]]
    Mailer["MailerService\n(SMTP / Mailpit / Resend)"]
  end

  Checkout --> OrderTable
  Webhook --> OrderTable
  Dashboard --> OrderTable
  Ack --> OrderTable
  Ack --> ActivityTable
  StatusPatch --> OrderTable
  StatusPatch --> ActivityTable
  MfgMilestone --> ActivityTable
  CustUpdate --> ActivityTable
  CustUpdate --> DeliveryTable
  CancelFlow --> OrderTable
  CancelFlow --> ActivityTable
  CancelFlow --> DeliveryTable
  DeliveryTable --> BullQueue
  BullQueue --> Mailer
  ActivityTable --> CustomerTimeline
```

---

## 2. Database Schema & Entity Relationships

The order lifecycle is backed by three models across [`order.prisma`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/prisma/models/order/order.prisma) and [`order_activity.prisma`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/prisma/models/order/order_activity.prisma), linked to [`user.prisma`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/prisma/models/auth/user.prisma).

```mermaid
erDiagram
  User ||--o{ Order : "places (userId)"
  User ||--o{ Order : "acknowledges (acknowledgedById)"
  User ||--o{ OrderActivity : "records (staffId)"
  Order ||--|{ OrderItem : "contains"
  Order ||--o{ Payment : "paid via"
  Order ||--o{ OrderActivity : "logs"
  OrderActivity ||--o| OrderNotificationDelivery : "notifies via"

  Order {
    uuid id PK
    uuid userId FK
    enum status "PENDING | CONFIRMED | PROCESSING | SHIPPED | DELIVERED | CANCELLED | RETURNED"
    datetime acknowledgedAt "Null until staff acknowledges"
    uuid acknowledgedById FK "Staff user who acknowledged"
    decimal grandTotal
    json shippingAddress
    datetime placedAt
  }

  OrderActivity {
    uuid id PK
    uuid orderId FK
    uuid staffId FK "Nullable for system events"
    string eventType "Plain string event identifier"
    string description "Human-readable summary"
    string updateCategory "Nullable category for customer updates"
    boolean isCustomerVisible "True = Storefront + Staff, False = Staff only"
    json metadata "Structured context (fromStatus, reason, etc.)"
    string idempotencyKey UK "Prevents duplicate mobile retries"
    datetime createdAt
  }

  OrderNotificationDelivery {
    uuid id PK
    uuid activityId FK "Unique 1:1 link to OrderActivity"
    uuid orderId FK
    string channel "EMAIL"
    string recipient "Customer email address"
    enum status "PENDING | SENT | FAILED (InvoiceEmailStatus)"
    int attempts "Delivery attempt counter"
    datetime sentAt
    string lastError
  }
```

---

## 3. Macro Order Status State Machine (`Order.status`)

`Order.status` tracks the high-level commercial and fulfilment stage of an order. Transitions are enforced in [`OrderService.updateOrderStatus`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L557-L695).

```mermaid
stateDiagram-v2
  [*] --> PENDING : Customer creates order at checkout
  PENDING --> CONFIRMED : Razorpay payment captured
  PENDING --> CANCELLED : Payment expired or cancelled before payment

  state CONFIRMED {
    [*] --> Unacknowledged : acknowledgedAt is NULL ("New Orders" Card)
    Unacknowledged --> Acknowledged : POST /acknowledge (sets acknowledgedAt)
  }

  CONFIRMED --> PROCESSING : Staff moves order to workshop (auto-acknowledges if needed)
  CONFIRMED --> CANCELLED : Staff cancels (Pre-Manufacturing)

  state PROCESSING {
    [*] --> WorkshopQueue : Awaiting MANUFACTURING_STARTED
    WorkshopQueue --> InManufacturing : POST /activities (MANUFACTURING_STARTED)
    InManufacturing --> QualityChecked : POST /activities (QUALITY_CHECK_COMPLETED)
    InManufacturing --> ReadyForDispatch : POST /activities (READY_FOR_DISPATCH)
  }

  PROCESSING --> SHIPPED : Staff dispatches order for delivery
  PROCESSING --> CANCELLED : Pre-Mfg direct cancel OR Post-Mfg Manager Approval

  SHIPPED --> DELIVERED : Staff marks delivered (optional verificationCode)
  DELIVERED --> RETURNED : Post-delivery return processed
```

### Dashboard Queue Mapping ([`OrderRepository.getDashboardStats`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.repository.ts#L298-L353))

All staff dashboard queries filter strictly for **paid orders** (`payments: { some: { status: 'PAID' } }`). Unpaid `PENDING` orders never clutter the staff companion app.

| Dashboard Card                          | Database Filter Rule                              | Purpose                                                                   |
| --------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| **New Orders** (`newOrders`)            | `status = CONFIRMED` AND `acknowledgedAt IS NULL` | Newly paid orders that no staff member has accepted yet.                  |
| **Processing** (`processing`)           | `status = PROCESSING`                             | Orders actively in workshop preparation, manufacturing, or quality check. |
| **Out for Delivery** (`outForDelivery`) | `status = SHIPPED`                                | Orders loaded onto delivery vehicles and in transit to the customer.      |
| **Completed** (`completed`)             | `status = DELIVERED`                              | Successfully handed over orders.                                          |

---

## 4. End-to-End Chronological Order Flow

### Phase 1. Customer Checkout & Payment Confirmation

1. **Checkout (`POST /api/v1/orders`)**: The customer submits their cart and shipping address. `OrderService.createOrder` creates an `Order` in `PENDING` status and initializes a Razorpay order.
2. **Payment Capture**: When Razorpay confirms payment (`PaymentStatus.PAID`), the order status transitions from `PENDING` to `CONFIRMED` and `placedAt` is stamped.
3. **Staff Visibility**: Because `status` is now `CONFIRMED`, `acknowledgedAt` is `null`, and a `PAID` payment record exists, the order immediately appears under the **New Orders** card on the Staff Companion dashboard.

---

### Phase 2. Staff Acknowledgement (`ORDER_ACKNOWLEDGED`)

When a staff member opens a new order and taps **Acknowledge**:

- **Endpoint**: `POST /api/v1/admin/orders/:orderId/acknowledge` ([`OrderService.acknowledgeOrder`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L504-L555))
- **What happens in the database**:
  1. Checks if `order.acknowledgedAt` is already set. If so, returns the order immediately (**idempotent**).
  2. Sets `Order.acknowledgedAt = now()` and `Order.acknowledgedById = staffUserId`.
  3. Inserts an internal `OrderActivity` row:
     - `eventType`: `"ORDER_ACKNOWLEDGED"`
     - `description`: `"Order acknowledged by staff."`
     - `isCustomerVisible`: `false`
- **Auto-Acknowledgement Fallback**: If a staff member skips the Acknowledge button and directly transitions a `CONFIRMED` order to `PROCESSING` via `PATCH /status`, [`OrderService.updateOrderStatus`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L640-L654) automatically stamps `acknowledgedAt` and `acknowledgedById` in the same transaction.

---

### Phase 3. Moving to Workshop (`CONFIRMED -> PROCESSING`)

When the workshop is ready to begin work on the order:

- **Endpoint**: `PATCH /api/v1/admin/orders/:orderId/status` with `{ "status": "PROCESSING", "notes": "..." }`
- **What happens in the database**:
  1. Updates `Order.status` to `PROCESSING`.
  2. Inserts a customer-visible `OrderActivity` row:
     - `eventType`: `"STATUS_TRANSITION"`
     - `description`: Staff `notes` (or fallback `"Order status updated to PROCESSING."`)
     - `isCustomerVisible`: `true`
     - `metadata`: `{ "fromStatus": "CONFIRMED", "toStatus": "PROCESSING" }`

---

### Phase 4. Shop-Floor Manufacturing Milestones (`POST .../activities`)

While the order remains in `PROCESSING`, craftsmen and supervisors log granular production milestones without changing `Order.status`.

- **Endpoint**: `POST /api/v1/admin/orders/:orderId/activities` ([`OrderService.recordOrderActivity`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L697-L767))
- **Allowed `eventType` values** ([`ALLOWED_MANUFACTURING_EVENT_TYPES`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/dto/order-activity.dto.ts#L4-L11)):

| `eventType`               | Allowed `Order.status`    | Default Description                         | Special Behavior                                                                                          |
| ------------------------- | ------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `MATERIAL_PREPARATION`    | `PROCESSING`              | `"Material preparation is underway."`       | Logs timber/fabric sourcing.                                                                              |
| `MANUFACTURING_STARTED`   | `PROCESSING`              | `"Manufacturing has started on the order."` | **Idempotent per order**. Flips `hasManufacturingStarted = true` and **locks direct staff cancellation**. |
| `MANUFACTURING_UPDATE`    | `PROCESSING`              | `"Manufacturing progress update recorded."` | General internal workshop note.                                                                           |
| `QUALITY_CHECK_COMPLETED` | `PROCESSING`              | `"Quality inspection completed."`           | Logs QA sign-off.                                                                                         |
| `READY_FOR_DISPATCH`      | `PROCESSING`              | `"Order is ready for dispatch."`            | Logs packaging completion.                                                                                |
| `DELIVERY_COORDINATION`   | `PROCESSING` or `SHIPPED` | `"Delivery coordination logged by staff."`  | Logs internal logistics scheduling.                                                                       |

```mermaid
sequenceDiagram
  autonumber
  actor Staff as Workshop Staff (Mobile)
  participant API as OrderAdminController
  participant Svc as OrderService
  participant DB as PostgreSQL (Prisma)

  Staff->>API: POST /api/v1/admin/orders/:id/activities<br/>{ eventType: "MANUFACTURING_STARTED", idempotencyKey: "k1" }
  API->>Svc: recordOrderActivity(orderId, staffId, dto)
  Svc->>DB: Check Order exists & status == PROCESSING
  Svc->>DB: Check idempotencyKey "k1" & existing MANUFACTURING_STARTED
  alt Already recorded
    DB-->>Svc: Return existing OrderActivity
  else First time recording
    Svc->>DB: INSERT OrderActivity (isCustomerVisible: false)
    DB-->>Svc: New OrderActivity row
  end
  Svc-->>API: OrderActivityResponseDto
  API-->>Staff: 201 Created
```

> [!IMPORTANT]
> Why `hasManufacturingStarted` depends on `POST /activities` rather than `PATCH /status`:
> Moving an order to `PROCESSING` (`PATCH /status`) only means the order has entered the workshop queue. Actual cutting and crafting begins when `POST /activities` is called with `eventType: "MANUFACTURING_STARTED"`. Only after that milestone is logged does [`getAdminOrderActivities`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L780) compute `hasManufacturingStarted: true`.

---

### Phase 5. Customer Updates & Asynchronous Email Delivery (`POST .../customer-updates`)

At any point, staff with `orders:message` permission can send a progress update, delay notice, or delivery message to the customer.

- **Endpoint**: `POST /api/v1/admin/orders/:orderId/customer-updates` ([`OrderService.createCustomerUpdate`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L1080-L1169))
- **Categories (`updateCategory`)** ([`CUSTOMER_UPDATE_CATEGORIES`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/dto/create-customer-update.dto.ts#L3-L9)):
  - `PREDEFINED_UPDATE` (can use `templateKey`: `MANUFACTURING_STARTED`, `IN_PRODUCTION`, `PRODUCTION_DELAY`, `QUALITY_CHECK_PASSED`, `DELIVERY_COORDINATION`)
  - `CUSTOM_MESSAGE`
  - `MANUFACTURING_UPDATE`
  - `DELAY_NOTIFICATION`
  - `DELIVERY_COORDINATION`

```mermaid
sequenceDiagram
  autonumber
  actor Staff as Staff App
  participant API as OrderAdminController
  participant Svc as OrderService
  participant DB as PostgreSQL
  participant Queue as BullMQ (order-notification)
  participant Worker as OrderNotificationProcessor
  participant Mail as MailerService (Mailpit / Resend)

  Staff->>API: POST /admin/orders/:id/customer-updates<br/>{ category: "MANUFACTURING_UPDATE", message: "...", notifyCustomer: true }
  API->>Svc: createCustomerUpdate(orderId, staffId, dto)
  Svc->>DB: Transaction: INSERT OrderActivity (isCustomerVisible: true)<br/>+ INSERT OrderNotificationDelivery (status: PENDING)
  DB-->>Svc: activity + deliveryId
  Svc->>Queue: enqueueDeliveryJob(orderId, deliveryId)
  Svc-->>API: OrderActivityResponseDto (notification.status = "PENDING")
  API-->>Staff: 201 Created

  par Async Background Worker
    Queue->>Worker: process(job: send-order-update-email)
    Worker->>DB: Load OrderNotificationDelivery + OrderActivity + Order
    Worker->>Mail: sendOrderUpdateEmail(to, orderNumber, category, message)
    alt SMTP / Resend Succeeds
      Mail-->>Worker: OK
      Worker->>DB: UPDATE OrderNotificationDelivery<br/>SET status = 'SENT', sentAt = now(), attempts += 1
    else SMTP / Resend Throws Error
      Mail-->>Worker: Error
      Worker->>DB: UPDATE OrderNotificationDelivery<br/>SET status = 'FAILED', lastError = msg, attempts += 1
      Worker-->>Queue: Throw error (BullMQ retries up to 3x with exponential backoff)
    end
  end
```

---

### Phase 6. Dispatch & Delivery Handover (`SHIPPED -> DELIVERED`)

1. **Out for Delivery (`SHIPPED`)**:
   - Staff calls `PATCH /api/v1/admin/orders/:orderId/status` with `{ "status": "SHIPPED", "notes": "Dispatched via Bengaluru East truck" }`.
   - Creates a customer-visible `OrderActivity` with `eventType: "ORDER_DISPATCHED"`.
2. **Delivered (`DELIVERED`)**:
   - Delivery staff calls `PATCH /api/v1/admin/orders/:orderId/status` with:
     ```json
     {
       "status": "DELIVERED",
       "notes": "Handed over to Rohan Sharma at main reception",
       "verificationCode": "DELIV-4921"
     }
     ```
   - Creates a customer-visible `OrderActivity` with `eventType: "ORDER_DELIVERED"` and stores `verificationCode` inside `metadata`.

---

## 5. Two-Tier Order Cancellation Flow

Because made-to-order furniture consumes custom-cut timber and fabric once production starts, [`OrderService.cancelOrder`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L819-L959) and [`OrderService.approveCancellation`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L961-L1078) enforce a **two-tier cancellation policy** based on whether a `MANUFACTURING_STARTED` activity exists on the order.

```mermaid
flowchart TD
  Start["Staff calls POST /api/v1/admin/orders/:id/cancel\n{ reason, internalNotes, requestApproval }"] --> CheckStatus{"Is Order status\nCONFIRMED or PROCESSING?"}
  CheckStatus -- "No (e.g. SHIPPED / DELIVERED)" --> ErrState["400 Bad Request\n(OrderIllegalStateTransitionException)"]
  CheckStatus -- "Yes" --> CheckMfg{"Does Order have a\nMANUFACTURING_STARTED\nactivity?"}

  CheckMfg -- "No (Pre-Manufacturing)" --> ImmediateCancel["1. Update Order.status = CANCELLED\n2. Log CANCELLATION_EXECUTED (isCustomerVisible: true)\n3. Enqueue Customer Cancellation Email\n4. Return cancellationState: CANCELLED"]

  CheckMfg -- "Yes (Post-Manufacturing)" --> CheckReqFlag{"Is requestApproval == true?"}
  CheckReqFlag -- "No" --> ErrRestricted["409 Conflict\n(OrderCancellationRestrictedException)\nDirect cancellation blocked after manufacturing starts"]

  CheckReqFlag -- "Yes" --> LogRequest["1. Keep Order.status = PROCESSING\n2. Log CANCELLATION_REQUESTED (isCustomerVisible: false)\n3. Expose pendingCancellationRequest on Timeline\n4. Return cancellationState: APPROVAL_REQUESTED"]

  LogRequest --> ManagerReview["Manager (ADMIN / MASTER) calls\nPOST /api/v1/admin/orders/:id/cancel/approve\n{ resolutionNotes }"]
  ManagerReview --> ApproveExec["1. Update Order.status = CANCELLED\n2. Log CANCELLATION_APPROVED (isCustomerVisible: true)\n3. Enqueue Customer Cancellation Email\n4. Return cancellationState: CANCELLED"]
```

> [!NOTE]
> **Made-to-Order Inventory Rule**: Staff cancellations via `POST /admin/orders/:id/cancel` and `POST /admin/orders/:id/cancel/approve` intentionally do **not** increment `Inventory.quantity`, because custom-ordered items are produced per order rather than drawn from pre-built warehouse stock.

---

## 6. Complete `OrderActivity` Event Catalog & Visibility Matrix

Every row in `OrderActivity` belongs to one of two visibility tiers:

- **`isCustomerVisible: false` (Internal Shop-Floor Only)**: Visible only on `GET /api/v1/admin/orders/:orderId/activities`. Includes the `staff` actor object (`id`, `name`, `role`) and internal `metadata`.
- **`isCustomerVisible: true` (Customer Storefront + Staff)**: Returned on both the staff timeline and the customer storefront (`GET /api/v1/orders/:orderId/activities`).

| `eventType`               | Created By Endpoint                         | `isCustomerVisible` | Emails Customer?            | When It Is Recorded                                                                      |
| ------------------------- | ------------------------------------------- | ------------------- | --------------------------- | ---------------------------------------------------------------------------------------- |
| `ORDER_ACKNOWLEDGED`      | `POST .../acknowledge`                      | `false`             | No                          | Staff accepts a newly `CONFIRMED` order.                                                 |
| `STATUS_TRANSITION`       | `PATCH .../status`                          | `true`              | No                          | Order moves to `PROCESSING` (or general status change).                                  |
| `MATERIAL_PREPARATION`    | `POST .../activities`                       | `false`             | No                          | Workshop starts preparing wood/fabric (`PROCESSING`).                                    |
| `MANUFACTURING_STARTED`   | `POST .../activities`                       | `false`             | No                          | Workshop begins cutting/crafting (`PROCESSING`). Flips `hasManufacturingStarted = true`. |
| `MANUFACTURING_UPDATE`    | `POST .../activities`                       | `false`             | No                          | Internal workshop progress note (`PROCESSING`).                                          |
| `QUALITY_CHECK_COMPLETED` | `POST .../activities`                       | `false`             | No                          | Internal QA inspection passed (`PROCESSING`).                                            |
| `READY_FOR_DISPATCH`      | `POST .../activities`                       | `false`             | No                          | Item packed and awaiting truck (`PROCESSING`).                                           |
| `DELIVERY_COORDINATION`   | `POST .../activities`                       | `false`             | No                          | Internal logistics note (`PROCESSING` or `SHIPPED`).                                     |
| `CUSTOMER_UPDATE`         | `POST .../customer-updates`                 | `true`              | Optional (`notifyCustomer`) | Staff sends a message or predefined update to the customer.                              |
| `ORDER_DISPATCHED`        | `PATCH .../status` (`SHIPPED`)              | `true`              | No                          | Order transitions to `SHIPPED`.                                                          |
| `ORDER_DELIVERED`         | `PATCH .../status` (`DELIVERED`)            | `true`              | No                          | Order transitions to `DELIVERED` (stores `verificationCode` in `metadata`).              |
| `CANCELLATION_EXECUTED`   | `POST .../cancel`                           | `true`              | Yes (auto)                  | Pre-manufacturing order cancelled immediately by staff.                                  |
| `CANCELLATION_REQUESTED`  | `POST .../cancel` (`requestApproval: true`) | `false`             | No                          | Post-manufacturing cancellation requested by staff; order stays `PROCESSING`.            |
| `CANCELLATION_APPROVED`   | `POST .../cancel/approve`                   | `true`              | Yes (auto)                  | Manager (`ADMIN`/`MASTER`) approves a pending cancellation request.                      |

---

## 7. Staff Permission Matrix (`PermissionsGuard`)

All `/api/v1/admin/orders/*` endpoints require `@Roles(UserRole.ADMIN, UserRole.MASTER, UserRole.STAFF)`.

- `ADMIN` and `MASTER` users bypass granular permission checks and have full access to all endpoints, including `POST .../cancel/approve`.
- `STAFF` users are checked against their `User.permissions` array by [`PermissionsGuard`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/auth/guards/permissions.guard.ts):

| Permission Key                      | Granted Endpoints                                                                                                                                                                                                                                                       |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orders:read`                       | `GET /admin/orders/dashboard-stats`<br/>`GET /admin/orders`<br/>`GET /admin/orders/:orderId`<br/>`GET /admin/orders/:orderId/activities`                                                                                                                                |
| `orders:update`                     | `POST /admin/orders/:orderId/acknowledge`<br/>`PATCH /admin/orders/:orderId/status` (except `DELIVERED` for `STAFF`)<br/>`POST /admin/orders/:orderId/activities`                                                                                                       |
| `orders:deliver`                    | Required for `STAFF` when calling `PATCH /admin/orders/:orderId/status` with `status: "DELIVERED"` (checked in [`OrderService.updateOrderStatus`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts#L566-L578)) |
| `orders:message`                    | `POST /admin/orders/:orderId/customer-updates`                                                                                                                                                                                                                          |
| `orders:cancel`                     | `POST /admin/orders/:orderId/cancel`                                                                                                                                                                                                                                    |
| _Manager Only (`ADMIN` / `MASTER`)_ | `POST /admin/orders/:orderId/cancel/approve`                                                                                                                                                                                                                            |

---

## 8. Key Source Files in `timmbr-core`

- **Prisma Models**:
  - [`prisma/models/order/order.prisma`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/prisma/models/order/order.prisma)
  - [`prisma/models/order/order_activity.prisma`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/prisma/models/order/order_activity.prisma)
  - [`prisma/models/auth/user.prisma`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/prisma/models/auth/user.prisma)
- **Controllers & Routes**:
  - [`src/order/order.routes.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.routes.ts)
  - [`src/order/controllers/order.admin.controller.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/controllers/order.admin.controller.ts)
  - [`src/order/controllers/order.controller.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/controllers/order.controller.ts)
- **Business Logic, Repository, & Mapper**:
  - [`src/order/order.service.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.service.ts)
  - [`src/order/order.repository.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.repository.ts)
  - [`src/order/order.mapper.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/order.mapper.ts)
- **Email Queue & Templates**:
  - [`src/order/queue/order-notification.service.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/queue/order-notification.service.ts)
  - [`src/order/queue/order-notification.processor.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/order/queue/order-notification.processor.ts)
  - [`src/mailer/templates/order-update-email.template.ts`](file:///c:/Users/Nexus/Desktop/Coding%20Playground/projects/timmbr/timmbr-core/src/mailer/templates/order-update-email.template.ts)
