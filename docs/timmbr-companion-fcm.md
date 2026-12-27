# Timmbr Companion — Phase 2: Push Notifications

## 1. Objective

Implement push notifications in Timmbr Companion so staff receive important order updates directly on their mobile devices.

This phase extends the existing Timmbr Companion application and `timmbr-core` backend. It does not introduce another backend service or database.

## 2. Technology

| Component             | Technology                             |
| --------------------- | -------------------------------------- |
| Mobile notifications  | Expo Notifications                     |
| Android delivery      | Firebase Cloud Messaging (FCM)         |
| iOS delivery          | Apple Push Notification service (APNs) |
| Push delivery service | Expo Push Service                      |
| Backend               | Existing NestJS `timmbr-core`          |
| Job processing        | Existing BullMQ + Redis                |
| Token storage         | Existing PostgreSQL database           |

## 3. Notification Flow

Example: A customer successfully pays for an order.

1. Razorpay sends a payment webhook.
2. `timmbr-core` verifies the payment.
3. The backend updates the order status to `CONFIRMED`.
4. The backend creates a notification job in BullMQ.
5. The notification worker retrieves active staff device tokens belonging to the relevant organization.
6. The worker sends the notification to Expo Push Service.
7. Expo forwards it through FCM (Android) or APNs (iOS).
8. The staff member receives the notification.
9. When tapped, the app opens the relevant order details and fetches the latest order data from the backend.

Push notification delivery must never block order confirmation or payment processing.

## 4. Staff Device Registration

When a staff member logs into Timmbr Companion:

1. Request notification permission.
2. Generate an Expo Push Token.
3. Send the token to `timmbr-core`.
4. Save the device registration in PostgreSQL.

### Database: StaffDevice

| Field            | Description                     |
| ---------------- | ------------------------------- |
| `id`             | Unique device record            |
| `staffId`        | Associated staff member         |
| `organizationId` | Associated organization         |
| `expoPushToken`  | Expo push token                 |
| `platform`       | ANDROID / IOS                   |
| `deviceName`     | Optional device name            |
| `isActive`       | Whether the device is active    |
| `lastUsedAt`     | Last registration or usage time |
| `createdAt`      | Registration timestamp          |

A staff member can register multiple devices.

The Expo Push Token must be unique. The backend must derive the staff member and organization from the authenticated session rather than trusting client-supplied IDs.

### API endpoints

- `POST /staff/devices/register` — Register or update a device.
- `DELETE /staff/devices/:deviceId` — Remove a device registration.
- `PATCH /staff/devices/:deviceId/deactivate` — Deactivate a device.

Deactivate or unregister the relevant device when a staff member logs out.

## 5. Notification Events

Initial notification events:

| Event                    | Notification                               |
| ------------------------ | ------------------------------------------ |
| `ORDER_CONFIRMED`        | A new order has been confirmed.            |
| `ORDER_CANCELLED`        | An order has been cancelled.               |
| `CANCELLATION_REQUESTED` | A cancellation requires manager attention. |

Only notify staff belonging to the relevant organization and authorized to access the affected order.

Do not send notifications for every manufacturing event or customer update in the initial release.

## 6. Backend Architecture

Use the existing BullMQ infrastructure.

Create or extend a notification module containing:

- `ExpoPushService` — Sends push notifications through Expo.
- `NotificationProcessor` — Processes notification jobs.
- `NotificationQueue` — Handles asynchronous jobs.
- `StaffDevice` — Stores registered devices.

### Triggering notifications

When an important business event occurs, the backend creates a notification job.

Example:

```ts
await notificationQueue.add(
  'order-confirmed',
  {
    orderId: order.id,
    organizationId: order.organizationId,
  },
  {
    jobId: `order-confirmed:${order.id}`,
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 3000,
    },
  },
);
```

The worker retrieves the relevant device tokens and sends the notification.

For reliable event processing, prefer writing an outbox event in the same PostgreSQL transaction as the order update, then enqueueing it for BullMQ processing. This prevents a notification event from being lost if Redis is temporarily unavailable.

## 7. Example Notification Payload

```json
{
  "title": "New order received",
  "body": "A new order has been confirmed.",
  "data": {
    "type": "ORDER_CONFIRMED",
    "orderId": "order-uuid"
  },
  "sound": "default"
}
```

Keep notification payloads small. Do not include sensitive customer information in lock-screen notifications.

## 8. Mobile App Integration

Install:

```bash
npx expo install expo-notifications expo-device expo-constants
```

Implement:

- Permission request.
- Expo Push Token generation.
- Device registration with the backend.
- Foreground notification handling.
- Notification tap handling.
- Deep linking to order details.
- Device deactivation during logout.

Use an Expo development build or production build for testing push notifications. Do not rely on Expo Go for this implementation.

## 9. Firebase and Expo Configuration

### Firebase

1. Create a Firebase project.
2. Register the Android application using package ID `com.timmbr.companion`.
3. Configure Firebase Cloud Messaging.
4. Download the Android `google-services.json` configuration file.
5. Configure FCM V1 credentials through EAS.

### Expo / EAS

1. Configure the Expo project ID.
2. Configure the FCM V1 service account credentials through EAS.
3. Configure APNs credentials for iOS production notifications.
4. Configure an Expo Push Security Access Token if push security is enabled.
5. Create a development build and test notifications on physical devices.

Never bundle Firebase service-account credentials or private APNs keys inside the mobile application.

## 10. Delivery Tracking and Error Handling

- Store Expo push ticket IDs and notification delivery state.
- Check Expo push receipts to identify delivery errors.
- Deactivate tokens that return `DeviceNotRegistered`.
- Retry temporary network errors and rate limits using BullMQ.
- Avoid creating duplicate notification jobs for the same business event.
- Treat push notifications as best-effort alerts, not as the source of truth.

The app must always fetch current order information from `timmbr-core` when a notification is opened.

## 11. Security and Organization Isolation

- Staff can register only their own devices.
- Notifications must never cross organization boundaries.
- Only active and authorized staff devices should receive relevant notifications.
- Validate all notification event data on the backend.
- Never expose Firebase or Expo server credentials to the mobile application.

## 12. Phase 2 Deliverables

- [ ] Firebase project and FCM configuration.
- [ ] Expo push notification configuration.
- [ ] APNs configuration for iOS.
- [ ] StaffDevice database model and migration.
- [ ] Device registration and deactivation APIs.
- [ ] Mobile notification permission and token registration.
- [ ] Backend Expo Push Service integration.
- [ ] BullMQ notification processor.
- [ ] Order confirmation notification.
- [ ] Order cancellation notification.
- [ ] Notification tap navigation to order details.
- [ ] Error handling and invalid token cleanup.
- [ ] Testing on physical Android and iOS devices.

## 13. Out of Scope

- Customer push notifications.
- Chat or real-time messaging.
- Notifications for every order activity.
- Marketing and promotional notifications.
- Advanced notification preferences.
- Complex notification analytics.

**Expected outcome:** Staff members receive relevant order notifications on their registered devices, and tapping a notification opens the corresponding order in Timmbr Companion.
