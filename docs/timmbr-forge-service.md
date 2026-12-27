# Timmbr Processing Service

## Product Requirements Document (PRD)

**Project:** Timmbr  
**Service:** Processing Service  
**Technology:** Rust, SQLx, PostgreSQL, Redis Streams, Cloudflare R2  
**Integration:** Existing NestJS backend  
**Document status:** Architecture and requirements approved; detailed implementation design pending

---

# 1. Executive Summary

Timmbr requires a dedicated background-processing service to handle resource-intensive, long-running and asynchronous operations without increasing the responsibilities of its existing NestJS backend.

The proposed solution is a Rust-based Processing Service.

The service will initially support bulk product imports through CSV and XLSX files. However, its architecture must be reusable for future processing workloads, including:

- Bulk product imports and updates.
- Invoice generation.
- Media processing.
- Bulk inventory operations.
- Product and catalog exports.
- Data reconciliation.
- Scheduled and delayed operations.
- Other background and computationally intensive tasks.

The Processing Service will operate alongside the existing NestJS backend and share the existing PostgreSQL database, Redis infrastructure and Cloudflare R2 storage.

NestJS will remain the public API gateway and retain ownership of customer-facing and administrative APIs. Rust will own the execution of background workloads.

The architecture should support a future transition towards centralized background processing without requiring a complete redesign.

# 2. Objectives

## 2.1 Primary objectives

1. Introduce a dedicated Rust processing service.
2. Move resource-intensive product import execution outside NestJS.
3. Support reliable asynchronous job execution.
4. Implement configurable concurrency and resource limits.
5. Maintain database consistency with the existing Timmbr catalog.
6. Provide import validation, preview, progress and error reporting.
7. Support job cancellation, retries and recovery.
8. Reuse existing infrastructure wherever possible.
9. Establish a reusable foundation for future background workloads.

## 2.2 Non-objectives

The initial release will not:

- Replace the existing NestJS backend.
- Replace BullMQ immediately.
- Introduce a separate PostgreSQL database.
- Require a separate Redis deployment.
- Expose public APIs directly from Rust.
- Implement every future processing workload.
- Introduce a distributed microservice architecture for each workload.

# 3. Architecture Overview

## 3.1 High-level architecture

The architecture follows a hybrid execution model.

NestJS owns the public application interface and job submission. Rust owns background execution.

```mermaid
flowchart TB
    Admin["Admin Console"]
    Nest["NestJS Backend / API Gateway"]
    DB[("PostgreSQL")]
    Outbox["Transactional Outbox"]
    Redis[("Existing Redis")]
    Rust["Rust Processing Service"]
    R2Import["Private Import Bucket"]
    R2Media["Existing Product Media Bucket"]
    WS["NestJS WebSocket Gateway"]

    Admin --> Nest
    Nest --> R2Import
    Nest --> DB
    DB --> Outbox
    Outbox --> Redis
    Redis --> Rust
    Rust --> DB
    Rust --> R2Import
    Rust --> R2Media
    Rust --> WS
    WS --> Admin
```

The diagram represents logical responsibilities. The final event-publishing and WebSocket integration will be implemented through explicit internal contracts.

## 3.2 Technology stack

| Component          | Technology                  |
| ------------------ | --------------------------- |
| Processing service | Rust                        |
| Database access    | SQLx                        |
| Database           | Existing PostgreSQL         |
| Job queue          | Redis Streams               |
| Existing queue     | BullMQ                      |
| Object storage     | Cloudflare R2               |
| Public API         | NestJS                      |
| Real-time progress | NestJS WebSockets           |
| Import formats     | CSV and XLSX                |
| Deployment         | Separate worker service     |
| Observability      | Structured logs and metrics |

## 3.3 Infrastructure strategy

The initial implementation must reuse existing infrastructure.

**PostgreSQL**

- Use the existing Timmbr database.
- Introduce dedicated processing-related tables.
- Keep existing catalog models intact unless a migration is required.
- Use SQLx for Rust database operations.

**Redis**

- Reuse the existing Redis deployment.
- Introduce a dedicated processing namespace and Redis Streams.
- Keep existing BullMQ queues operational.
- Do not consume BullMQ internal queue structures from Rust.

**Cloudflare R2**

- Use a separate private bucket for import files.
- Use the existing product media bucket for permanent product images.
- Avoid storing large file contents or image binaries inside Redis.

A separate Redis deployment may be introduced later if workload isolation becomes necessary.

# 4. Service Responsibilities

## 4.1 NestJS responsibilities

NestJS remains the application's public gateway.

It owns:

- Import upload endpoint.
- Import record creation.
- Import configuration.
- Validation preview endpoints.
- Import confirmation.
- Job submission.
- Job status and result APIs.
- Cancellation requests.
- Download authorization.
- WebSocket progress delivery.
- Product cache invalidation.
- Admin authorization and access control.

## 4.2 Rust responsibilities

Rust owns:

- Redis Streams consumption.
- Job execution.
- Import file downloading and parsing.
- CSV/XLSX processing.
- Reference data retrieval.
- Product and variant validation.
- Product group processing.
- Inventory adjustments.
- Attribute assignments.
- Image downloads.
- R2 image uploads.
- Processing progress persistence.
- Retry and recovery handling.
- Error report generation.
- Internal health and readiness endpoints.

Rust must not expose public product import management APIs.

## 4.3 Ownership boundaries

| Responsibility                     | Owner                        |
| ---------------------------------- | ---------------------------- |
| Public API contracts               | NestJS                       |
| Admin authorization                | NestJS                       |
| Job execution                      | Rust                         |
| Queue consumption                  | Rust                         |
| Job submission                     | NestJS initially             |
| Transactional outbox               | PostgreSQL / NestJS producer |
| Catalog persistence during imports | Rust                         |
| Database schema migrations         | Prisma workflow              |
| ProductListing synchronization     | PostgreSQL triggers          |
| WebSocket delivery                 | NestJS                       |
| Cache invalidation                 | NestJS subscribers           |
| Error report generation            | Rust                         |

# 5. Product Import Module

Product import is the first supported workload.

## 5.1 Supported file formats

The initial release supports:

- CSV
- XLSX

A downloadable template must be available for both formats.

The templates must include:

- Column descriptions.
- Required and optional fields.
- Sample products.
- Sample products with multiple variants.
- Sample product-level and variant-level attributes.
- Image URL examples.
- Inventory examples.
- Supported status values.
- Import instructions.

## 5.2 Product representation

The import file uses **one row per variant**.

Product-level information is repeated across the rows belonging to the same product.

Example:

| Product slug | Title        | Variant SKU | Price | Inventory |
| ------------ | ------------ | ----------- | ----: | --------: |
| wooden-chair | Wooden Chair | WC-BLK      |  2500 |        25 |
| wooden-chair | Wooden Chair | WC-WHT      |  2600 |        30 |
| wooden-chair | Wooden Chair | WC-BRN      |  2700 |        15 |

A simple product is represented by one row and one default variant.

A variable product is represented by multiple rows.

All products must have at least one ProductVariant because price, SKU and inventory belong to the variant model.

## 5.3 Product grouping

Rows sharing the same product identity form one product group.

The importer must:

- Group rows by external reference when available.
- Otherwise group by product slug.
- Verify repeated product-level fields are consistent.
- Deduplicate product-level image processing.
- Reject the entire product group when conflicting product-level data is found.
- Reject duplicate SKUs within an import group or across the import file.

A product group is the unit of database transaction and failure isolation.

## 5.4 Product matching

Products are matched using:

1. External product reference, when supplied.
2. Product slug, when no external reference is supplied.

External references must be stored in a dedicated mapping structure with uniqueness scoped to their source.

Matching must never depend on product title.

## 5.5 Import modes

The administrator selects one of three import modes.

| Mode        | Existing product | New product |
| ----------- | ---------------- | ----------- |
| Create only | Reject           | Create      |
| Update only | Update           | Reject      |
| Upsert      | Update           | Create      |

### Create only

- Reject matching existing products.
- Create new products and variants.
- Reject SKU conflicts.

### Update only

- Require an existing product.
- Update matching product and variant records.
- Reject missing products.
- Preserve existing variants absent from the file.

### Upsert

- Update matching products.
- Create products that do not exist.
- Match existing variants by SKU.
- Create new variants when appropriate.
- Preserve variants missing from the import.

## 5.6 Update behaviour

When updating an existing product:

- Fields omitted from the import remain unchanged.
- Existing descriptions, HSN codes and other optional fields are preserved when omitted.
- Existing variants absent from the import remain unchanged.
- Matching variants are updated by SKU.
- Existing product status is preserved unless an explicit override is provided.
- Existing archived products may be updated but remain archived unless explicitly changed.

# 6. Product and Variant Fields

The importer must support the existing Product and ProductVariant models.

## 6.1 Product fields

- Title.
- Slug.
- Description.
- Short description.
- Product status.
- HSN code.
- GST rate.
- Brand.
- Category.
- Product attributes.
- Product images.

## 6.2 Variant fields

- SKU.
- Price.
- Compare-at price.
- Currency.
- Variant status.
- Default variant selection.
- Variant attributes.
- Variant images.
- Initial inventory.

## 6.3 Default variant

The importer must support an `is_default` column.

Rules:

- An explicit selection takes precedence.
- If no selection is provided for a new product, the first variant becomes the default.
- Existing default variants remain unchanged unless explicitly overridden.
- Only one default variant may exist per product.
- The existing PostgreSQL partial unique index must remain authoritative.

## 6.4 Product status

The administrator selects the default status before execution.

Supported statuses:

- `DRAFT`
- `ACTIVE`
- `ARCHIVED`

An optional per-product status can override the selected default.

New products default to `DRAFT`.

Existing product status remains unchanged when omitted.

Publishing must only occur after successful database processing of the product group.

# 7. Category, Brand and Attribute Integration

## 7.1 Categories

Categories must already exist.

Matching supports:

- Category slug.
- Category name.

Slug is preferred.

Ambiguous name matches must be rejected.

Inactive or archived categories must not be accepted for products intended for publication.

## 7.2 Brands

Brands must already exist.

Matching supports:

- Brand slug.
- Brand name.

Slug is preferred.

Ambiguous matches must be rejected.

Inactive and archived brands must be handled according to the existing catalog eligibility rules.

## 7.3 Attribute definitions

The importer must retrieve existing attribute definitions.

It must not create attribute definitions.

Global definitions are managed through the existing Attributes administration section.

Product-scoped definitions remain API/seed-managed and must be resolved when they exist.

## 7.4 Attribute types

Supported types:

- `STRING`
- `INTEGER`
- `DECIMAL`
- `LIST`
- `BOOLEAN`

## 7.5 Attribute options

Global option-based attributes must resolve against existing options.

Supported resolution:

- Option slug.
- Case-insensitive option label.

Unknown options cause the affected product group to fail.

The importer must not automatically create new options.

Product-scoped definitions remain free-text attributes according to the existing implementation.

## 7.6 Attribute column naming

Attribute columns use namespaced keys.

Examples:

```text
product.material
product.weight
variant.color
variant.size
```

The importer resolves these keys against existing definitions and verifies:

- Definition existence.
- Correct scope.
- Supported value type.
- Valid option mapping.
- Correct product/variant association.

The existing database integrity constraints must be preserved.

# 8. Inventory Integration

Inventory is created automatically when a variant is created.

The importer must preserve this existing invariant.

## 8.1 Initial inventory

The default initial inventory for a new variant is 25 units.

Inventory can also be supplied explicitly in the import file.

The default is configurable.

For existing variants:

- Omitted inventory means no inventory change.
- Explicit inventory means an absolute quantity update.

## 8.2 Inventory updates

Example:

Existing inventory:

- Quantity: 40
- Reserved quantity: 5
- Available quantity: 35

Imported quantity:

- Quantity: 60
- Reserved quantity: 5
- Available quantity: 55

The imported quantity represents physical quantity, not available quantity.

The importer must reject quantities below the reserved quantity.

## 8.3 Inventory transaction records

Explicit inventory changes must create `InventoryTransaction` records.

Use:

- Type: `ADJUSTMENT`
- `quantityBefore`
- `quantityAfter`
- Signed quantity difference
- `referenceType = PRODUCT_IMPORT`
- `referenceId = import ID`
- `createdBy = admin ID`

Inventory updates must be concurrency-safe and use appropriate row locking.

The existing inventory service rules and audit expectations must be preserved.

# 9. Image Processing

## 9.1 Image sources

The import file contains external image URLs.

Multiple image URLs are separated using a pipe character (`|`).

Example:

```text
product_image_urls:
https://cdn.example.com/front.jpg|https://cdn.example.com/back.jpg

variant_image_urls:
https://cdn.example.com/black.jpg|https://cdn.example.com/black-side.jpg
```

Images can belong to either:

- Product.
- ProductVariant.

## 9.2 Image actions

The import supports an `image_action` field.

| Action    | Behaviour                                        |
| --------- | ------------------------------------------------ |
| `REPLACE` | Replace existing image associations              |
| `APPEND`  | Preserve existing images and add new images      |
| `KEEP`    | Preserve existing images without adding new ones |

Default action: `KEEP`.

The first successfully imported image becomes primary when no existing primary image is being preserved.

Image ordering must be represented using `sortOrder`.

## 9.3 Image processing workflow

1. Read image URLs.
2. Validate URL and protocol.
3. Reject private/internal network destinations.
4. Download image with timeout and size limits.
5. Validate image content and file type.
6. Upload to the existing product media bucket.
7. Persist the resulting R2 storage key.
8. Create ProductImage association.
9. Clean up temporary or orphaned objects when necessary.

The worker must never store external source URLs as permanent ProductImage storage keys.

## 9.4 Image failures

Image failures do not automatically invalidate the product.

The importer should:

- Retry transient failures.
- Preserve successful image uploads.
- Continue importing valid product data.
- Record failed image URLs and reasons.
- Mark the relevant result as having warnings.

## 9.5 R2 bucket separation

Two storage locations must remain separate.

**Private import bucket**

Stores:

- Original CSV/XLSX files.
- Temporary import artifacts.
- Import-related files subject to retention.

**Existing product media bucket**

Stores:

- Permanent product images.
- Product and variant image assets.

Product images must use the existing MediaService-compatible storage-key structure.

# 10. Validation and Preview

## 10.1 Validation lifecycle

After upload, the system validates the file before allowing processing.

Validation includes:

- File type and structure.
- Required columns.
- Product identity.
- Duplicate product groups.
- Duplicate SKUs.
- Category and brand resolution.
- Attribute definitions and options.
- Variant limits.
- Product-level consistency.
- Price and inventory formats.
- Image URL structure.

## 10.2 Partial validation

The system uses partial validation.

Valid product groups can proceed.

Invalid product groups are excluded and reported.

An invalid product group does not block other valid groups.

## 10.3 Preview

The administrator receives a validation summary.

Example:

| Metric               | Count |
| -------------------- | ----: |
| Total product groups |    50 |
| Valid groups         |    43 |
| Invalid groups       |     5 |
| Groups with warnings |     2 |

The preview should provide row-level or product-group-level errors.

After review, the administrator explicitly confirms processing.

Critical constraints must be checked again during execution because database data may change after preview.

# 11. Processing Limits and Concurrency

All limits must be configurable.

Initial defaults:

| Configuration                | Initial default |
| ---------------------------- | --------------: |
| Maximum products per import  |              50 |
| Maximum variants per product |              20 |
| Concurrent imports           |               2 |
| Batch size                   |              10 |
| Initial inventory            |              25 |
| Retry attempts               |               3 |

The limits must not be hardcoded into the processing implementation.

Additional configurable limits:

- Maximum upload file size.
- Maximum image file size.
- Maximum images per product.
- Image download timeout.
- Maximum concurrent image downloads.
- Database connection pool size.
- Maximum concurrent product-group processing.
- Job execution timeout.
- Retry delay and backoff.
- Maximum processing duration.

Product count and variant count must be tracked separately.

# 12. Processing Transactions and Failure Isolation

## 12.1 Transaction boundary

Each product group is processed inside an independent PostgreSQL transaction.

A transaction includes:

- Product creation or update.
- Variant creation or update.
- Inventory creation.
- Inventory adjustment.
- Attribute value assignments.
- Product and variant image associations after successful uploads.

If a critical database operation fails, the entire product group transaction rolls back.

Other product groups continue processing independently.

## 12.2 External operations

Cloudflare R2 operations cannot participate in PostgreSQL transactions.

Therefore:

- Upload images before final image associations are committed.
- Track uploaded object keys.
- Clean up orphaned uploads after database failures.
- Avoid deleting old image associations until replacement uploads are ready.
- Use durable processing state to recover from interrupted work.

## 12.3 Idempotency

Processing must be idempotent.

Retries must not create:

- Duplicate products.
- Duplicate variants.
- Duplicate inventory transactions.
- Duplicate image associations.
- Duplicate external reference mappings.

The implementation must maintain durable row/group processing state and operation identifiers.

# 13. Cancellation, Retries and Recovery

## 13.1 Cancellation

Administrators can cancel an import.

Cancellation behaviour:

1. Stop scheduling new product groups.
2. Allow active database transactions to complete or roll back.
3. Mark unprocessed groups as cancelled.
4. Preserve successfully imported product groups.
5. Record the final cancellation state.

Cancellation is cooperative and must not interrupt a PostgreSQL transaction halfway through.

## 13.2 Retry strategy

The system uses a resume-and-retry approach.

- Successfully processed groups are not repeated.
- Failed groups can be retried.
- Unfinished batches resume.
- Image failures can be retried independently.
- Permanent validation errors are not retried automatically.

Use exponential backoff for transient failures.

## 13.3 Worker crash recovery

The system must detect abandoned jobs.

Recovery should:

- Identify jobs with expired processing leases.
- Determine which groups completed successfully.
- Recover pending and interrupted work.
- Requeue eligible jobs.
- Prevent simultaneous execution of the same job through locking or lease ownership.

# 14. Job Management

## 14.1 Job model

The processing platform should support a generalized job model.

It must support:

- Job type.
- Job payload/reference.
- Priority.
- Execution status.
- Retry configuration.
- Attempt count.
- Scheduled execution time.
- Started and completed timestamps.
- Lease/heartbeat information.
- Error details.
- Result reference.

Detailed import-specific information belongs in dedicated import tables rather than an oversized generic job payload.

## 14.2 Job capabilities

The architecture should support:

- Immediate execution.
- Delayed execution.
- Scheduled execution.
- Priority levels.
- Cancellation.
- Retries.
- Job dependencies.
- Dead-letter handling.

Capabilities will be introduced incrementally.

Initial priority levels:

- `LOW`
- `NORMAL`
- `HIGH`

The initial import workflow can use `NORMAL` by default.

Scheduled execution does not need to be fully exposed in the first release.

## 14.3 Job status lifecycle

The initial import lifecycle:

| Status                  | Meaning                          |
| ----------------------- | -------------------------------- |
| `UPLOADED`              | File received                    |
| `VALIDATING`            | Validation in progress           |
| `AWAITING_CONFIRMATION` | Preview ready                    |
| `QUEUED`                | Waiting for worker               |
| `PROCESSING`            | Worker executing                 |
| `CANCELLING`            | Cancellation requested           |
| `CANCELLED`             | Import stopped                   |
| `COMPLETED`             | All eligible groups succeeded    |
| `COMPLETED_WITH_ERRORS` | Some groups failed or had errors |
| `FAILED`                | Import-level failure             |

Row/group-level statuses must be tracked separately.

## 14.4 Duplicate file detection

Calculate a file hash during upload.

If an identical file has been uploaded previously:

- Warn the administrator.
- Show the previous import reference when available.
- Allow re-import after confirmation.

Identical files must not be automatically blocked.

# 15. Redis Streams and Queue Architecture

## 15.1 Redis infrastructure

Use the existing Redis server.

Do not introduce a separate Redis deployment for the first release.

Redis Streams will be used for Rust-compatible job delivery.

BullMQ remains operational for existing invoice jobs.

## 15.2 Queue separation

Use dedicated processing namespaces.

Example:

```text
timmbr:processing:jobs
timmbr:processing:dead-letter
timmbr:processing:scheduled
```

The exact stream and consumer-group structure will be finalized during technical design.

## 15.3 Delivery semantics

Use at-least-once delivery.

Exactly-once execution must not be assumed.

Idempotency and durable database state provide duplicate protection.

The consumer must:

- Read using consumer groups.
- Acknowledge only after durable state transitions.
- Recover pending messages.
- Handle abandoned consumers.
- Retry transient failures.
- Move exhausted jobs into dead-letter handling.

## 15.4 Transactional outbox

Job creation must be reliable.

The NestJS producer should create the job record and outbox event in the same PostgreSQL transaction.

A publisher dispatches pending outbox records to Redis Streams.

This prevents a job from being committed to PostgreSQL without a corresponding queue publication.

## 15.5 BullMQ coexistence

BullMQ and Redis Streams are separate queue implementations sharing Redis infrastructure.

Rust must not attempt to consume BullMQ's internal Redis data structures.

Invoice generation can remain on BullMQ initially.

Migration of existing background workloads can happen gradually.

# 16. Database Design

The Processing Service will use the existing PostgreSQL database.

A dedicated processing schema or clearly namespaced processing tables should be introduced.

The final model names and relationships will be determined after detailed schema design.

Proposed logical entities:

| Entity                   | Responsibility                     |
| ------------------------ | ---------------------------------- |
| ProcessingJob            | Generic job metadata and lifecycle |
| ProcessingOutbox         | Reliable queue publication         |
| ProductImport            | Import-level metadata and summary  |
| ProductImportGroup       | Product-group processing state     |
| ProductImportIssue       | Validation and execution errors    |
| ProductImportAsset       | Image and asset processing state   |
| ProductExternalReference | External source-to-product mapping |

## 16.1 Database requirements

- Use UUID identifiers consistently with existing models.
- Store timestamps in UTC.
- Use database constraints for uniqueness and integrity.
- Index frequently queried lifecycle and reference fields.
- Use transactions for state transitions.
- Avoid storing large file contents or image binaries.
- Avoid duplicating existing catalog data unnecessarily.
- Ensure Prisma migrations and SQLx queries remain compatible.

## 16.2 Prisma ownership

Prisma remains the schema and migration source of truth.

Rust accesses the same database through SQLx.

Any new tables or indexes must be reflected in the Prisma schema and migration workflow.

Rust must not independently mutate the database schema.

# 17. Existing Catalog Integration Requirements

These requirements are mandatory.

## 17.1 Product and variant integrity

Preserve:

- Globally unique SKUs.
- One default variant per product.
- Existing product/variant status semantics.
- Automatic inventory creation for new variants.
- Existing category and brand relations.
- Existing cascade and foreign-key constraints.

## 17.2 ProductListing synchronization

`ProductListing` is maintained by PostgreSQL triggers.

Rust must never insert, update or delete ProductListing directly.

The existing `refresh_product_listing()` logic remains authoritative.

The worker must account for trigger execution during bulk writes and avoid unnecessary repeated database statements.

## 17.3 Attribute integrity

Preserve:

- Attribute scope.
- Attribute type.
- Option resolution.
- Canonical option values.
- Product/variant assignment rules.
- Unique assignment constraints.
- Foreign-key relationships.

## 17.4 Inventory integrity

Preserve:

- Quantity.
- Reserved quantity.
- Available quantity calculation.
- Inventory transaction history.
- Concurrency-safe adjustments.

## 17.5 Cache invalidation

The existing NestJS ProductCacheService uses an in-memory Map.

Rust database writes will not automatically invalidate those caches.

Integration requirement:

1. Rust completes a successful catalog transaction.
2. Rust publishes a product invalidation event through Redis Pub/Sub.
3. NestJS instances subscribe to the event.
4. Each instance invalidates relevant local cache entries.
5. Existing TTL remains the fallback for missed events.

Cache invalidation must occur after commit.

Redis Pub/Sub must not be treated as durable job delivery.

# 18. Cloudflare R2 Integration

## 18.1 Import storage

Use the separate private import bucket.

Source files must not be publicly accessible.

NestJS owns upload authorization and import-file access.

Rust receives the necessary object key and credentials to download the file.

## 18.2 Product media

Use the existing product media bucket for permanent images.

Rust must use the existing product media key conventions and preserve compatibility with MediaService.

## 18.3 Retention

Original import files:

- Default retention: 30 days.

Generated error reports:

- Default retention: 30 days.

Both retention values must be configurable.

# 19. Import History and Error Reports

## 19.1 Import history

Retain import metadata and summary for 90 days by default.

Store:

- Import ID.
- Original filename.
- File hash.
- Import mode.
- Selected product status.
- Administrator ID.
- Upload timestamp.
- Processing start and completion timestamps.
- Total product groups.
- Successful groups.
- Failed groups.
- Groups with warnings.
- Final status.

## 19.2 Error report

Generate a downloadable CSV report.

Columns:

- Original row number.
- Product slug.
- External reference.
- Variant SKU.
- Error code.
- Human-readable error.
- Suggested correction, where possible.

The report must distinguish:

- Validation errors.
- Database execution errors.
- Image processing warnings.
- Cancelled groups.

NestJS must authorize report downloads.

# 20. Real-Time Progress

## 20.1 Delivery architecture

Rust owns progress persistence.

NestJS owns WebSocket delivery.

The worker must not depend on WebSocket delivery for job correctness.

## 20.2 Progress events

Events should include:

- Import ID.
- Job ID.
- Current status.
- Total groups.
- Processed groups.
- Successful groups.
- Failed groups.
- Warning count.
- Current stage.
- Timestamp.

Progress should be persisted periodically and at important lifecycle transitions, not after every individual row.

## 20.3 Recovery

The admin console must also support HTTP-based status retrieval.

If the administrator disconnects or refreshes the page, it should retrieve the latest persisted progress.

WebSocket events are notifications, not the source of truth.

# 21. Security

The Processing Service must follow least-privilege principles.

## 21.1 Database

- Dedicated Rust database credentials.
- Restricted database permissions.
- No reuse of public API credentials.
- No unnecessary access to authentication tables.
- Secure connection configuration.

## 21.2 Redis

- Dedicated Redis ACL credentials where supported.
- Restrict access to processing namespaces.
- Keep existing Redis consumers isolated logically.
- Protect queue payloads from sensitive information.

## 21.3 R2

- Private import bucket.
- Separate permissions for source files and permanent media.
- No public import-file URLs.
- Restrict credentials to required bucket operations.

## 21.4 External image downloads

Implement SSRF protections.

The worker must:

- Allow only approved URL schemes.
- Reject localhost and private IP destinations.
- Validate DNS resolution.
- Protect against DNS rebinding.
- Revalidate redirects.
- Restrict response size.
- Enforce connection and read timeouts.
- Validate actual image content, not only file extensions.

## 21.5 File validation

- Verify actual file format.
- Enforce upload limits.
- Protect against malformed CSV/XLSX files.
- Avoid unrestricted decompression of XLSX archives.
- Reject unsupported file types.
- Prevent malicious spreadsheet content from being interpreted as executable instructions.

# 22. Observability

The service must provide structured logging and operational metrics.

## 22.1 Logging

Include:

- Job ID.
- Import ID.
- Product group ID.
- Product ID.
- Variant ID.
- Processing stage.
- Attempt number.
- Error code.
- Execution duration.

Avoid logging credentials, private URLs or unnecessary customer information.

## 22.2 Metrics

Track:

- Jobs queued.
- Jobs completed.
- Jobs failed.
- Queue waiting time.
- Processing duration.
- Product groups processed.
- Image download failures.
- Image upload failures.
- Retry counts.
- Abandoned jobs.
- Database pool utilization.
- Worker memory and CPU utilization.

## 22.3 Health endpoints

Rust exposes internal endpoints for:

- Liveness.
- Readiness.

Readiness should verify the required database and Redis connectivity.

These endpoints are not public application APIs.

# 23. Deployment and Resource Management

The Rust worker will run as a separate service from NestJS.

The hosting provider and resource allocation will be decided after capacity and cost estimation.

Initial infrastructure constraints:

- Reuse existing PostgreSQL.
- Reuse existing Redis.
- Reuse existing product media bucket.
- Use a separate private import bucket.
- Avoid introducing additional infrastructure unless necessary.

Resource limits must be configurable.

The worker must use bounded:

- Job concurrency.
- Product-group concurrency.
- Database connections.
- Image download concurrency.
- Memory consumption.

The system must not overwhelm the existing application or database.

# 24. Future Extensibility

The Processing Service must be workload-oriented rather than import-specific.

Future workload examples:

| Workload           | Potential responsibility          |
| ------------------ | --------------------------------- |
| Product imports    | CSV/XLSX catalog processing       |
| Invoice generation | PDF rendering                     |
| Product exports    | CSV/XLSX generation               |
| Media processing   | Image transformation              |
| Inventory updates  | Bulk stock operations             |
| Reconciliation     | Catalog and inventory consistency |
| Email operations   | Bulk email processing             |
| Scheduled tasks    | Time-based background execution   |

Each workload should have:

- A defined job type.
- A payload contract.
- Validation rules.
- Execution handler.
- Retry policy.
- Cancellation behaviour.
- Result contract.
- Observability.

The initial release only needs to implement product imports, but the underlying processing architecture must not make future workloads dependent on product-import-specific assumptions.

# 25. Acceptance Criteria

The initial release is considered complete when the following requirements are satisfied.

## Infrastructure

- [ ] Rust worker starts independently of NestJS.
- [ ] Rust connects to existing PostgreSQL.
- [ ] Rust connects to existing Redis.
- [ ] Redis Streams consumer group is operational.
- [ ] Existing BullMQ jobs continue to function.
- [ ] Private R2 import bucket is integrated.

## Import functionality

- [ ] CSV import works.
- [ ] XLSX import works.
- [ ] Downloadable templates are available.
- [ ] Simple products are supported.
- [ ] Variable products are supported.
- [ ] Create-only mode works.
- [ ] Update-only mode works.
- [ ] Upsert mode works.
- [ ] External reference and slug matching work.
- [ ] Product-level and variant-level attributes work.
- [ ] Product-level and variant-level images work.
- [ ] Inventory initialization and updates work.
- [ ] Default variant selection works.

## Validation and processing

- [ ] Validation preview works.
- [ ] Partial validation works.
- [ ] Invalid groups are excluded.
- [ ] Valid groups can be processed.
- [ ] Each product group is transactional.
- [ ] Duplicate SKUs are rejected.
- [ ] Missing update fields are preserved.
- [ ] Existing variants missing from the import are preserved.
- [ ] Image failures are reported without necessarily failing products.
- [ ] Configurable processing limits work.

## Reliability

- [ ] Jobs survive application restarts.
- [ ] Abandoned jobs can be recovered.
- [ ] Retry handling is idempotent.
- [ ] Cancellation works.
- [ ] Error reports are generated.
- [ ] Import history is retained according to policy.
- [ ] Duplicate file uploads produce warnings.

## Integration

- [ ] ProductListing triggers remain functional.
- [ ] Inventory transactions are recorded.
- [ ] Attribute database constraints remain satisfied.
- [ ] Product cache invalidation works across NestJS instances.
- [ ] WebSocket progress works.
- [ ] HTTP status recovery works.
- [ ] R2 orphan cleanup works.

## Security and operations

- [ ] Database credentials are restricted.
- [ ] Redis access is restricted.
- [ ] External image URL validation prevents SSRF.
- [ ] File and image size limits work.
- [ ] Structured logs are available.
- [ ] Health and readiness endpoints work.

# 26. Implementation Phases

The implementation should be divided into manageable phases.

## Phase 1 — Processing Foundation

- Rust application setup.
- Configuration management.
- SQLx integration.
- Redis Streams integration.
- Generic job lifecycle.
- Transactional outbox.
- Consumer groups.
- Retry and recovery foundations.
- Health and readiness endpoints.

## Phase 2 — Import Infrastructure

- Import database models.
- File upload integration.
- Private R2 bucket integration.
- CSV/XLSX parsers.
- Template generation.
- Validation engine.
- Preview API integration.
- Confirmation and queue submission.

## Phase 3 — Catalog Processing

- Product matching.
- Product creation and updates.
- Variant creation and updates.
- Attribute resolution.
- Inventory integration.
- Product group transactions.
- ProductListing trigger compatibility.
- Product cache invalidation.

## Phase 4 — Media and Reliability

- Image download pipeline.
- R2 media uploads.
- Image association management.
- Orphan cleanup.
- Cancellation.
- Retry and recovery.
- Error report generation.

## Phase 5 — NestJS and Admin Integration

- Import lifecycle APIs.
- WebSocket progress integration.
- Status and result APIs.
- Download authorization.
- Import history.
- Admin console integration.

## Phase 6 — Validation and Release

- Functional testing.
- Database integrity testing.
- Retry and crash-recovery testing.
- Concurrency testing.
- Resource usage measurement.
- Security testing.
- Deployment and operational verification.

# 27. Deferred Decisions

These items are deliberately left for detailed technical design rather than treated as blockers.

| Decision                               | When to finalize              |
| -------------------------------------- | ----------------------------- |
| Exact processing database schema       | Before Phase 1 implementation |
| Redis Stream and consumer-group layout | Phase 1                       |
| Delayed/scheduled job implementation   | When scheduling is introduced |
| Deployment provider                    | After resource estimation     |
| Worker CPU/RAM allocation              | After benchmarking            |
| Final database pool limits             | After load testing            |
| Exact file/image size limits           | Before production release     |
| Detailed CSV/XLSX column specification | Phase 2                       |
| Invoice migration from BullMQ          | Future phase                  |

# 28. Final Architectural Direction

Timmbr Processing Service will be a dedicated Rust-based background execution platform.

It will initially focus on reliable product imports while providing the foundation for centralized processing of future background workloads.

The architecture prioritizes:

1. Reuse of existing infrastructure.
2. Clear separation of API and execution responsibilities.
3. Database consistency and idempotent execution.
4. Reliable queue delivery and crash recovery.
5. Controlled resource consumption.
6. Compatibility with existing Timmbr modules.
7. Incremental migration of future background workloads.

**The governing principle: Rust owns execution, NestJS owns the public application interface, and PostgreSQL remains the source of truth.**
