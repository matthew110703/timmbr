# Timmbr Staff Companion

## Product & Technical Implementation Specification

**Project:** Timmbr\
**Application:** Timmbr Companion\
**Platform:** React Native (Expo)\
**Backend:** Existing Timmbr Core (NestJS)\
**Database:** Existing PostgreSQL database (Prisma)\
**Status:** Functional requirements finalized

---

# 1. Project Overview

Timmbr Staff Companion is a lightweight mobile application exclusively for organization staff.

Its primary purpose is to help staff members manage customer orders, track made-to-order furniture production, communicate progress to customers, and coordinate deliveries.

Timmbr organizations operate primarily on a made-to-order business model. Products such as sofas and furniture are manufactured or customized specifically after a customer places an order.

The application is not intended to be a miniature version of Timmbr Console.

It should focus exclusively on order fulfilment and customer communication.

### Core principles

- Minimal and task-oriented mobile experience.
- Fast access to orders and customer information.
- Simple, controlled order state transitions.
- Manufacturing progress recorded independently of order status.
- Customer updates without requiring status changes.
- Optional email notifications.
- Strict organization-level access control.
- No inventory or warehouse management functionality.

# 2. Technology Stack

| Layer                 | Technology                                                        |
| --------------------- | ----------------------------------------------------------------- |
| Mobile application    | React Native                                                      |
| Development framework | Expo                                                              |
| Navigation            | Expo Router                                                       |
| API integration       | TanStack Query                                                    |
| Local state           | Zustand, only where necessary                                     |
| Backend               | Existing NestJS application                                       |
| ORM                   | Prisma                                                            |
| Database              | PostgreSQL                                                        |
| Authentication        | Existing Timmbr authentication infrastructure, extended for staff |
| Push notifications    | Expo Notifications                                                |
| Email notifications   | Existing Timmbr email infrastructure                              |
| Background jobs       | Existing BullMQ infrastructure, if applicable                     |

The mobile application must communicate with the existing Timmbr Core APIs.

Do not introduce a separate backend, database, or order management service.

# 3. Authentication and Authorization

The application is exclusively for organization staff.

Staff members must authenticate using dedicated staff access.

Requirements:

- Every staff account must belong to an organization.
- Staff permissions must be enforced by the backend.
- Every order request must be scoped to the authenticated organization.
- Staff must not access orders belonging to other organizations.
- Only authorized staff can perform order transitions and cancellation.
- Cancellation permissions must be enforced server-side.
- Staff actions must be auditable.

Suggested permissions:

- `orders:read`
- `orders:update`
- `orders:message`
- `orders:cancel`
- `orders:deliver`

Permissions should be extensible without introducing unnecessary role complexity in the first release.

# 4. Application Navigation

Use three primary navigation destinations:

1. Dashboard
2. Orders
3. Profile

The application should prioritize order-related operations.

Avoid adding unrelated administration functionality.

# 5. Dashboard

The dashboard provides an overview of the organization's active and completed orders.

It contains four clickable statistic cards.

### Statistics

| Card                  | Definition                                                               |
| --------------------- | ------------------------------------------------------------------------ |
| New Orders            | Paid orders in CONFIRMED status that have not been acknowledged by staff |
| Processing            | Orders currently in PROCESSING status                                    |
| Out for Delivery      | Orders in SHIPPED status                                                 |
| Completed / Delivered | Orders in DELIVERED status                                               |

**Important:** New Orders is a presentation-level classification, not a new order status.

Use a separate acknowledgement marker or equivalent order metadata to distinguish newly confirmed orders from acknowledged orders.

Do not introduce a NEW order status.

### Card interactions

Every statistic card must be clickable.

On interaction, navigate to the Orders screen with the corresponding status/filter applied.

### Dashboard additional content

- Recent orders.
- Order creation timestamps.
- Customer names.
- Order identifiers.
- Current order status.

Statistics must be calculated using organization-scoped backend queries.

# 6. Orders Listing

Display all eligible orders belonging to the authenticated organization.

### Visibility rules

- Only successfully paid orders should appear.
- Unpaid orders must not appear.
- Failed payment orders must not appear.
- COD is not supported in the current business model.
- Cancelled orders should be accessible through an appropriate filter/history view.

### Order card information

Each order card should display:

- Small product thumbnail.
- Order number.
- Customer name.
- Number of items.
- Order total.
- Payment method.
- Current order status.
- Order creation date/time.

Payment status should not be displayed.

Payment method should remain visible.

For orders containing multiple products, use a deterministic representative thumbnail, preferably the primary image of the first order item.

### Filters

- All eligible orders.
- Confirmed.
- Processing.
- Out for delivery.
- Delivered.
- Cancelled.

Include search by order number and customer details.

Implement pagination rather than loading every order at once.

# 7. Order Details

The order details screen must have two tabs:

## 7.1 Details

Display:

### Customer information

- Customer name.
- Phone number.
- Call customer action.

### Delivery information

- Recipient name.
- Delivery address.
- Landmark, if available.
- Contact number.
- Open in Maps action.

Use the device's supported map application through a map URL or native linking integration.

Do not implement delivery route optimization.

### Order items

Each item should display:

- Product thumbnail.
- Product title.
- Variant information, where applicable.
- SKU, where applicable.
- Quantity.
- Unit price.
- Item total.

Use the order's historical item snapshots rather than fetching current catalog prices.

### Order summary

- Subtotal.
- Discounts, if applicable.
- Shipping fee, if applicable.
- Tax.
- Grand total.
- Payment method.

All amounts must come from the persisted order data.

### Additional information

Display installation requirements where applicable.

Installation is optional and must not be assumed for every order.

## 7.2 Activity

Display a chronological activity timeline containing:

- Order status transitions.
- Manufacturing events.
- Customer updates.
- Delivery coordination events.
- Delivery confirmation.
- Cancellation events.
- Relevant staff actions.

Each activity should include:

- Activity type.
- Description.
- Timestamp.
- Staff identity, when applicable.

Clearly distinguish internal activities from customer-visible updates.

## 7.3 Persistent bottom action

The Update Order action must remain accessible at the bottom of the order details screen, regardless of the selected tab.

The action should open a context-aware bottom sheet.

# 8. Order Lifecycle

Use the existing order lifecycle wherever possible.

The expected lifecycle is:

PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED

CANCELLED is a separate terminal outcome.

### Status definitions

| Status     | Meaning                                              |
| ---------- | ---------------------------------------------------- |
| PENDING    | Order created, awaiting successful payment           |
| CONFIRMED  | Payment successfully completed and order confirmed   |
| PROCESSING | Furniture manufacturing or customization is underway |
| SHIPPED    | Furniture has been dispatched by the organization    |
| DELIVERED  | Customer has received the order                      |
| CANCELLED  | Order has been cancelled                             |

### Important payment rule

The customer-facing payment flow is:

1. Customer places an order.
2. Order enters PENDING.
3. Customer completes payment.
4. Backend verifies successful payment.
5. Order becomes CONFIRMED.
6. Order becomes visible in the staff application.

Never allow the mobile application to independently confirm payments.

Payment verification must remain within the existing Timmbr payment infrastructure.

### Transition rules

- CONFIRMED → PROCESSING
- PROCESSING → SHIPPED
- SHIPPED → DELIVERED

Only valid transitions should be accepted.

The backend must reject invalid transitions, regardless of what the mobile application displays.

Do not introduce a PACKED status.

Do not introduce a separate NEW status.

The dashboard label Out for Delivery should map to the existing SHIPPED status. Do not introduce an additional OUT_FOR_DELIVERY backend status unless the core order lifecycle is deliberately expanded later.

# 9. Manufacturing Tracking

Manufacturing progress must be tracked independently from the order status.

An order can remain PROCESSING for an extended period while multiple manufacturing activities take place.

### Manufacturing started event

When manufacturing actually begins, staff must be able to record a dedicated event:

`MANUFACTURING_STARTED`

This event must:

- Record the organization.
- Record the staff member.
- Record the affected order.
- Record the timestamp.
- Appear in the activity timeline.

It must not create another order status.

The manufacturing start event is also the boundary used by the cancellation restriction.

### Additional manufacturing events

Support an extensible event model for activities such as:

- MATERIAL_PREPARATION
- MANUFACTURING_STARTED
- MANUFACTURING_UPDATE
- QUALITY_CHECK_COMPLETED
- READY_FOR_DISPATCH

These are operational events, not order statuses.

Do not force staff to record every possible manufacturing event.

The first release should prioritize manufacturing started, optional progress updates, and quality-check completion.

# 10. Order Updates and Customer Communication

Customer updates must be independent of order state transitions.

An order can remain in PROCESSING while staff sends several customer updates.

Examples:

- Manufacturing has started.
- Your sofa is currently being manufactured.
- There is a slight delay in production.
- Your furniture has passed quality inspection.
- We would like to coordinate your delivery.

### Update categories

Support:

1. Predefined customer updates.
2. Custom customer messages.
3. Manufacturing-related updates.
4. Delay notifications.
5. Delivery coordination updates.

### Update behaviour

Each customer update must:

- Be associated with an order.
- Be associated with an organization.
- Record the staff member.
- Store the message.
- Store the timestamp.
- Be visible in the customer order activity/timeline.
- Remain independent of the order status.

### Notification options

The staff member must be able to choose between:

**Update only**

- Persist the customer update.
- Display it on the customer order tracking page.
- Do not send an email.

**Update and notify**

- Persist the customer update.
- Display it on the customer order tracking page.
- Send an email notification to the customer.

The email notification is optional.

### Notification implementation

- Persist the update before initiating notification delivery.
- Use asynchronous email processing.
- Use the existing Timmbr email infrastructure.
- Retry transient email delivery failures.
- Record notification delivery status independently.
- Avoid creating duplicate updates or notifications when retrying jobs.

The staff app must not wait for email delivery to complete before returning success for the persisted update.

# 11. Cancellation Workflow

Cancellation is an important part of the application because Timmbr products are manufactured specifically for individual customer orders.

Cancellation must be handled through a dedicated workflow rather than an ordinary customer update.

### Cancellation before manufacturing starts

Authorized staff can initiate cancellation, subject to the organization's applicable cancellation policy.

Mandatory information:

- Cancellation reason.
- Staff identity.
- Timestamp.

An optional internal explanation can also be captured.

### Cancellation after manufacturing starts

Normal staff cancellation must be restricted once `MANUFACTURING_STARTED` has been recorded.

Exceptional cancellation requests must require manager approval.

The application should clearly explain why direct cancellation is unavailable.

### Cancellation processing

The backend must handle:

1. Cancellation authorization.
2. Cancellation reason recording.
3. Approval, where required.
4. Order status transition to CANCELLED.
5. Customer notification.
6. Payment refund coordination, where applicable.

### Financial separation

Cancelling an order must not automatically imply that its payment has been refunded.

Refund processing must remain a separate financial operation with its own state and audit trail.

### Inventory considerations

There is no inventory management workflow in the current scope.

Do not implement stock adjustments, inventory reservations, or warehouse operations as part of this application.

# 12. Delivery Management

Delivery is handled by the organization's own staff.

Third-party logistics integrations are not part of the current scope.

### Delivery workflow

When an order transitions to SHIPPED:

- Record the dispatch event.
- Record the responsible staff member.
- Record the dispatch timestamp.
- Allow a customer update.
- Make delivery coordination possible through phone calls.

### Delivery coordination

Staff should be able to:

- Call the customer.
- View delivery address.
- Open the address in Maps.
- Send delivery-related customer updates.

Do not build a complex scheduling or route management system initially.

### Delivery confirmation

When marking an order DELIVERED:

- Validate the current order state.
- Record the delivery timestamp.
- Record the responsible staff member.
- Support delivery confirmation through an appropriate verification mechanism.

OTP-based confirmation is a recommended extension, but should be introduced only after its customer-side flow and verification rules are defined.

### Installation

Installation is optional.

Display installation information when applicable.

Do not introduce mandatory installation workflow steps for every order.

# 13. Backend Architecture and Integration

The mobile application must integrate with the existing Timmbr Core service.

Extend existing modules rather than creating duplicate business logic.

Suggested backend responsibilities:

| Module               | Responsibility                                 |
| -------------------- | ---------------------------------------------- |
| Staff Authentication | Staff authentication and authorization         |
| Staff Orders         | Organization-scoped order listing and details  |
| Order Transitions    | Validated order status transitions             |
| Order Activity       | Manufacturing and operational activity records |
| Customer Updates     | Customer-visible order updates                 |
| Notifications        | Email notification processing                  |
| Cancellation         | Cancellation authorization and approval        |
| Delivery             | Dispatch and delivery confirmation             |

These are logical responsibilities. They do not necessarily require separate NestJS modules if existing modules already provide the functionality.

### Suggested API capabilities

- Retrieve dashboard statistics.
- List and filter eligible orders.
- Retrieve order details.
- Retrieve order activity.
- Acknowledge a newly confirmed order.
- Transition an order to a valid next state.
- Record manufacturing events.
- Create customer updates.
- Request or execute cancellation.
- Approve exceptional cancellation.
- Record dispatch.
- Confirm delivery.

Use the existing API conventions, DTO validation, authentication guards, organization scoping and Prisma transaction patterns.

### Important backend requirements

- Organization-level data isolation.
- Server-side transition validation.
- Authorization on every mutation.
- Idempotency for critical operations.
- Audit logging.
- Concurrency protection against simultaneous updates.
- Proper pagination.
- Consistent error responses.

# 14. Data Model Considerations

Review existing Prisma models before introducing new tables.

Avoid duplicating existing order, payment, customer or organization data.

Potential extensions:

### Order acknowledgement

Store whether a confirmed order has been acknowledged by staff and the relevant acknowledgement metadata.

### Order activity

Suggested fields:

- id
- orderId
- organizationId
- staffId
- eventType
- description
- metadata
- createdAt

### Customer update

Suggested fields:

- id
- orderId
- organizationId
- staffId
- message
- updateType
- createdAt

### Notification record

Suggested fields:

- id
- customerUpdateId
- channel
- recipient
- status
- sentAt
- failureReason
- createdAt

### Cancellation approval

Introduce approval metadata or a dedicated cancellation request model if the existing order architecture does not support it.

### Data modelling principle

Order status, operational activity, customer communication and notification delivery must remain separate concepts.

Do not represent all of them through one status enum.

# 15. Security and Audit Requirements

Every staff mutation must be authenticated and authorized.

Never trust organization IDs, staff IDs, order ownership or permissions supplied by the mobile client.

Derive staff identity and organization membership from the authenticated server-side context.

All operations must be validated against the current database state.

Ensure that:

- Staff cannot access another organization's orders.
- Staff cannot send updates to unrelated orders.
- Staff cannot bypass cancellation restrictions.
- Staff cannot transition orders into invalid states.
- Customers cannot see internal staff activities.
- Email notification requests cannot be duplicated through repeated submissions.

# 16. Out of Scope

The following functionality is explicitly excluded from the initial release:

- Inventory management.
- Warehouse management.
- Stock adjustments.
- Product management.
- Catalog management.
- Manufacturing resource planning.
- Detailed production scheduling.
- Third-party logistics integrations.
- Route optimization.
- Complex delivery appointment management.
- Analytics and reporting.
- COD processing.
- Full administrative functionality.

# 17. Implementation Priorities

### Phase 1 — Foundation

- React Native and Expo setup.
- Navigation structure.
- Staff authentication.
- Organization context.
- API integration.
- Error handling and session management.

### Phase 2 — Order Management

- Dashboard statistics.
- Clickable statistic cards.
- Orders listing.
- Search and filters.
- Order details.
- Product thumbnails.
- Customer calling.
- Maps integration.

### Phase 3 — Order Operations

- Order transition workflows.
- Manufacturing started event.
- Manufacturing activity tracking.
- Cancellation restrictions.
- Exceptional cancellation approval.
- Delivery dispatch and confirmation.

### Phase 4 — Customer Communication

- Predefined customer updates.
- Custom messages.
- Update-only action.
- Update-and-notify action.
- Email queue integration.
- Notification delivery tracking.

### Phase 5 — Testing and Hardening

- Organization isolation tests.
- Authorization tests.
- State transition tests.
- Cancellation workflow tests.
- Duplicate request and idempotency tests.
- Notification retry tests.
- Mobile offline/error handling.
- End-to-end order fulfilment testing.

# 18. Acceptance Criteria

The initial release is considered complete when:

1. Authorized staff can authenticate into their organization.
2. Dashboard statistics display correct organization-scoped counts.
3. All four dashboard cards navigate to correctly filtered order listings.
4. Only successfully paid orders are displayed for fulfilment.
5. Orders can be searched and filtered.
6. Order cards and order details display product thumbnails.
7. Staff can view customer, delivery and payment method information.
8. Staff can call customers and open delivery addresses in Maps.
9. Staff can perform valid order state transitions.
10. Manufacturing progress can be recorded independently of order status.
11. Customer updates can be sent without changing order status.
12. Staff can choose update-only or update-and-notify.
13. Customer updates appear in the customer's order timeline.
14. Email notifications are processed asynchronously.
15. Normal cancellation is restricted after manufacturing starts.
16. Exceptional cancellation requires manager approval.
17. Cancellation and refund processing remain separate.
18. Delivery can be recorded and confirmed.
19. All staff operations are auditable.
20. Cross-organization data access is prevented.

---

## Final Architectural Direction

Timmbr Staff Companion is a focused mobile interface for the existing Timmbr commerce and order fulfilment infrastructure.

It does not own the order lifecycle, payment lifecycle, customer records or product catalog.

Timmbr Core remains the source of truth.

The mobile application provides staff with a streamlined way to execute authorized operations and keep customers informed throughout the made-to-order furniture journey.
