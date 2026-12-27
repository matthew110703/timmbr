# Timmbr — Product Review System

## Product Requirements Document (PRD)

**Project:** Timmbr  
**Module:** Product Reviews & Ratings  
**Document Type:** Product Requirements Document  
**Version:** 1.0  
**Status:** Ready for Technical Design  
**Platform:** Timmbr Storefront + Timmbr Core + Timmbr Admin Console

---

# 1. Overview

The Timmbr Product Review System allows customers to share their experiences with products they have purchased.

Customers can submit a rating, write a review, and attach photographs or videos showing the actual product they received. Other customers can read reviews, view customer-uploaded media, and mark reviews as helpful.

The system is designed specifically for Timmbr's multi-organization e-commerce platform, where products are displayed through a shared catalog and manufactured by individual organizations after customers place orders.

The primary objectives are:

- Help customers make informed purchasing decisions.
- Establish trust through verified-purchase reviews.
- Allow customers to share real product experiences through text, images and videos.
- Provide a transparent and reliable product rating system.
- Prevent duplicate, fraudulent and inappropriate reviews.
- Give platform administrators control over review moderation.

# 2. Goals and Objectives

## 2.1 Primary Goals

1. Introduce a 5-star product rating system.
2. Allow verified customers to review purchased products.
3. Support optional review titles and comments.
4. Support customer-uploaded images and videos.
5. Allow customers to edit previously submitted reviews.
6. Introduce helpful voting.
7. Automatically publish reviews that pass basic moderation checks.
8. Provide moderation capabilities to authorized administrators.
9. Display aggregate ratings and reviews on product pages.

## 2.2 Non-Goals

The initial release will not include:

- Product questions and answers.
- Organization replies to reviews.
- Customer-to-customer discussions.
- Review reporting.
- Review rewards, loyalty points or incentives.
- AI-generated review summaries.
- Advanced review analytics.
- Review import from external platforms.
- Organization-controlled review approval.
- Variant-specific ratings.

# 3. User Roles and Permissions

Timmbr currently supports four roles:

- MASTER
- ADMIN
- STAFF
- USER

The review system must integrate with the existing authorization model.

| Capability              | MASTER | ADMIN | STAFF | USER |
| ----------------------- | ------ | ----- | ----- | ---- |
| View published reviews  | Yes    | Yes   | Yes   | Yes  |
| Submit reviews          | No     | No    | No    | Yes  |
| Edit own review         | No     | No    | No    | Yes  |
| Vote helpful            | No     | No    | No    | Yes  |
| View moderation queue   | Yes    | Yes   | No    | No   |
| Approve reviews         | Yes    | Yes   | No    | No   |
| Reject reviews          | Yes    | Yes   | No    | No   |
| Hide published reviews  | Yes    | Yes   | No    | No   |
| Restore hidden reviews  | Yes    | Yes   | No    | No   |
| View moderation history | Yes    | Yes   | No    | No   |

**Authorization boundaries:**

- MASTER has platform-wide moderation access.
- ADMIN can moderate reviews belonging to organizations within their authorized administrative scope.
- STAFF has no review moderation permissions.
- USER can manage their own reviews and vote on other customers' reviews.

Administrators must not be allowed to suppress genuine negative reviews simply because of their rating.

# 4. Review System Requirements

## 4.1 Rating System

The system must support a five-star rating system.

Rating values:

- 1 star — Very poor
- 2 stars — Poor
- 3 stars — Average
- 4 stars — Good
- 5 stars — Excellent

Requirements:

- Rating is mandatory.
- Rating must be an integer between 1 and 5.
- Customers must be able to change their rating when editing a review.
- Ratings must contribute to the product's aggregate rating only when the review is published.

## 4.2 Review Title

Customers can optionally provide a title for their review.

Requirements:

- Title is optional.
- Title must support plain text.
- Title must have a configurable maximum character limit.
- Title must pass moderation checks.
- Title must be editable.

## 4.3 Review Comment

Customers can optionally provide a written review.

Requirements:

- Comment is optional.
- A customer can submit a rating without writing a comment.
- Comment supports lightweight rich-text formatting.
- Comment must be editable.
- Content must be sanitized before rendering.

### Supported formatting

The initial editor should support:

- Bold
- Italic
- Bulleted lists
- Numbered lists

The editor should not provide advanced document-formatting functionality such as custom fonts, font sizes, text colors, complex alignment or embedded content.

The goal is to provide enough formatting flexibility without turning the review editor into a full document editor.

# 5. Review Media

Media attachments are included in the initial release.

Since Timmbr primarily deals with physical furniture products, customers should be able to demonstrate the actual product they received.

## 5.1 Supported Media

| Media                 | Supported |
| --------------------- | --------- |
| Images                | Yes       |
| Videos                | Yes       |
| Multiple images       | Yes       |
| Multiple videos       | Yes       |
| Image previews        | Yes       |
| Video previews        | Yes       |
| Attachment removal    | Yes       |
| Attachment reordering | Yes       |

## 5.2 Media Limits

| Setting                   | Limit           |
| ------------------------- | --------------- |
| Maximum images per review | 5               |
| Maximum videos per review | 2               |
| Maximum video file size   | 25 MB per video |

The customer may submit a review without any attachments.

Image file-size and dimension limits should be established during technical design.

## 5.3 Media Upload Requirements

The system should reuse Timmbr's existing Cloudflare R2 presigned-upload infrastructure.

Requirements:

1. Customer requests an upload authorization.
2. Backend validates the requested media type and applicable limits.
3. Backend generates a presigned upload URL.
4. Customer uploads media directly to R2.
5. Backend verifies the uploaded object before associating it with the review.
6. Media is associated with the review through its storage key.

The system must not store permanent public URLs directly in the review record.

Additional requirements:

- Validate MIME types and actual file contents.
- Enforce file-size restrictions on the backend.
- Restrict unsupported file formats.
- Generate image thumbnails.
- Generate video thumbnails or previews where supported.
- Prevent unauthorized access to private or unassociated uploads.
- Clean up abandoned uploads.
- Clean up removed attachments when safe to do so.
- Preserve attachment ordering.

Media should not become publicly accessible merely because it has been uploaded. It must be associated with an eligible review and pass the applicable publication checks.

# 6. Review Eligibility and Verification

## 6.1 Verified Purchase Requirement

Only authenticated customers who have purchased the product can submit a review.

A review must be associated with an actual purchased product in the customer's order history.

The backend must independently validate eligibility. The storefront must never be trusted to establish verified-purchase status.

## 6.2 Review Eligibility Rules

A customer becomes eligible to review a product when:

1. The customer owns the order.
2. The order contains the requested product.
3. The order has reached the required delivery/completion state.
4. The order is not cancelled.
5. The customer has not already reviewed that product within that order.

The recommended eligibility trigger is `DELIVERED`.

This ensures customers have actually received the furniture before reviewing it.

For made-to-order products, this is particularly important because manufacturing and delivery may take considerable time.

## 6.3 One Review Per Product Per Order

The system must enforce one review per product per order.

Example:

**Order A**

- Sofa — 2 units
- Coffee table — 1 unit

The customer can submit:

- One review for the sofa.
- One review for the coffee table.

The customer cannot submit two separate reviews for the two sofa units.

If the customer purchases the same sofa in another order, they become eligible to submit another review after that order is delivered.

This rule must be enforced through a backend/database uniqueness constraint.

## 6.4 Verified Purchase Label

Every eligible published review must display a verified-purchase indicator.

The indicator must be derived from the verified order association rather than a customer-provided field.

Editing a review must not remove its verified-purchase association.

# 7. Review Editing

Customers must be able to edit their previously submitted reviews.

Editable fields:

- Rating
- Title
- Comment
- Media attachments

Rules:

1. A customer can edit only their own review.
2. Editing must not create another review.
3. The original purchase association must remain unchanged.
4. The original creation timestamp must be preserved.
5. The updated timestamp must change.
6. Media limits must be enforced after every modification.
7. Edited content must pass moderation checks again.

The system should maintain moderation history for edited reviews.

# 8. Helpful Voting

Customers can mark reviews as helpful.

The feature is intended to identify reviews that other customers find useful when evaluating products.

## 8.1 Voting Rules

- Only authenticated customers can vote.
- A customer can vote only once per review.
- A customer cannot vote on their own review.
- Customers can remove their existing vote.
- A customer can vote on multiple different reviews.
- Duplicate votes must be prevented by a database uniqueness constraint.

## 8.2 Vote Count

The helpful count must represent the number of active helpful votes.

The system should maintain accurate counts when customers add or remove votes.

The count may be maintained through an aggregate counter or calculated from vote records, depending on the technical design.

Only published reviews should accept helpful votes.

# 9. Review Moderation

## 9.1 Moderation Strategy

Timmbr will use automatic publication with moderation checks.

Reviews that pass the applicable checks should be published automatically.

Reviews that trigger suspicious-content rules should enter a pending moderation state.

This avoids unnecessary delays for genuine customers while allowing administrators to handle questionable submissions.

## 9.2 Review Statuses

The initial review lifecycle will support:

| Status    | Description                                             |
| --------- | ------------------------------------------------------- |
| PENDING   | Awaiting moderation                                     |
| PUBLISHED | Visible to customers                                    |
| REJECTED  | Rejected following moderation                           |
| HIDDEN    | Previously published but currently unavailable publicly |

### Status behaviour

**PENDING**

- Not visible on public product pages.
- Does not contribute to aggregate ratings.
- Visible to authorized moderators.

**PUBLISHED**

- Visible on product pages.
- Contributes to aggregate ratings.
- Accepts helpful votes.
- Displays the verified-purchase indicator.

**REJECTED**

- Not visible publicly.
- Does not contribute to aggregate ratings.
- Remains available for authorized moderation history.

**HIDDEN**

- Removed from public visibility.
- Does not contribute to aggregate ratings.
- Remains available to authorized administrators.

## 9.3 Automatic Moderation Checks

The moderation system should identify:

- Spam and promotional content.
- Suspicious external links.
- Abusive or offensive language.
- Personal information, including phone numbers and email addresses.
- Repeated or suspicious submissions.
- Potentially inappropriate media.
- Content unrelated to the reviewed product.

Moderation checks should cover the title, comment and uploaded media.

The initial release can use rule-based checks and existing moderation capabilities. Advanced AI-based moderation is not a mandatory dependency.

**Important:** Negative ratings and criticism must not independently trigger rejection.

A genuine one-star review must have the same publication opportunity as a genuine five-star review.

## 9.4 Administrator Moderation Actions

MASTER and authorized ADMIN users must be able to:

- View pending reviews.
- View published reviews.
- View rejected reviews.
- View hidden reviews.
- Approve pending reviews.
- Reject pending reviews.
- Hide published reviews.
- Restore hidden reviews.
- View review details and attachments.
- View moderation history.

Every moderation action must record:

- Review ID.
- Administrator ID.
- Action performed.
- Reason, where applicable.
- Timestamp.

## 9.5 Moderation History

Moderation history must be retained independently of the current review status.

This is important for accountability and resolving disputes.

# 10. Product Rating Aggregation

Every product should display an aggregate rating calculated from its published reviews.

## 10.1 Average Rating

The average rating is calculated as:

Average Rating = Sum of Published Review Ratings / Number of Published Reviews

Example:

| Rating  | Number of reviews |
| ------- | ----------------: |
| 5 stars |                10 |
| 4 stars |                 5 |
| 3 stars |                 3 |
| 2 stars |                 1 |
| 1 star  |                 1 |

Total reviews: 20

Average rating: 4.15 / 5

The displayed average should be rounded to two decimal places.

## 10.2 Rating Distribution

The system should support rating distribution:

- 5-star count
- 4-star count
- 3-star count
- 2-star count
- 1-star count

This information will be displayed on the product detail page.

## 10.3 Aggregation Rules

Only PUBLISHED reviews contribute to:

- Average rating.
- Total review count.
- Rating distribution.

Pending, rejected and hidden reviews must be excluded.

When a review is published, hidden, rejected or otherwise changes publication eligibility, the product aggregate must be updated accordingly.

Helpful votes must not influence the average product rating.

## 10.4 Product-Level Reviews

Reviews belong to products, not individual variants.

All variants of the same product share:

- Reviews.
- Average rating.
- Total review count.
- Rating distribution.

Variant-specific ratings are outside the initial scope.

# 11. Storefront Requirements

## 11.1 Product Detail Page

The product detail page should display:

- Average rating.
- Total number of published reviews.
- Rating distribution.
- Customer reviews.
- Verified-purchase labels.
- Review titles and comments.
- Customer-uploaded images.
- Customer-uploaded videos.
- Helpful vote counts.

The review section should support pagination or incremental loading.

## 11.2 Review Sorting

The initial release should support:

1. Newest.
2. Oldest.
3. Highest rating.
4. Lowest rating.
5. Most helpful.

Sorting must be performed against published reviews only.

## 11.3 Review Filtering

Customers should be able to filter reviews by:

- Star rating.
- Reviews containing images.
- Reviews containing videos.

The interface should clearly communicate the currently selected filter.

## 11.4 Review Submission

Customers should be able to access the review submission interface from their eligible order or product review section.

The interface should:

- Display the purchased product.
- Display the verified-purchase context.
- Provide a required star-rating selector.
- Provide optional title and comment fields.
- Allow media attachments.
- Display attachment limits.
- Allow customers to preview and remove attachments.
- Provide submission feedback.

The customer should not be able to submit a review if they are not eligible.

## 11.5 Customer Review Management

Customers should be able to view their previously submitted reviews and edit them.

The review management interface should show:

- Product information.
- Rating.
- Review title.
- Submission date.
- Current moderation status.
- Edit action.

Pending and rejected reviews should not appear as publicly published reviews.

# 12. Multi-Organization Requirements

Timmbr is a multi-organization platform.

The review system must respect organization boundaries.

Requirements:

1. Every review must be associated with a product.
2. The product determines its organization ownership.
3. Reviews must not be displayed under unrelated products or organizations.
4. Organization administrators must only moderate reviews within their authorized scope.
5. MASTER must have platform-wide moderation access.
6. Organization administrators must not be able to manipulate ratings or remove genuine negative feedback merely because it is unfavorable.

The storefront should display reviews for the product regardless of which organization is responsible for manufacturing it, subject to the product's ownership and catalog rules.

# 13. Notifications

The initial release does not require a dedicated review notification system.

However, the architecture should allow future notifications for:

- Review submission.
- Review publication.
- Review rejection.
- Review moderation decisions.

Notification preferences and automated review-request emails can be considered separately.

# 14. Phase 2 Scope

The following features are explicitly deferred.

| Feature                  | Description                                                     |
| ------------------------ | --------------------------------------------------------------- |
| Review reporting         | Customers can report inappropriate reviews.                     |
| Report management        | Administrators can investigate and resolve reports.             |
| Advanced AI moderation   | More sophisticated text and media moderation.                   |
| Review analytics         | Organization and platform review analytics.                     |
| Review request emails    | Automated post-delivery review requests.                        |
| Organization replies     | Authorized organization representatives can respond to reviews. |
| Review summaries         | AI-generated summaries of customer feedback.                    |
| Advanced abuse detection | Suspicious voting and review-pattern detection.                 |

Review reporting is deliberately excluded from the initial release because it requires additional administrative workflows in Timmbr Console.

# 15. Business Rules and Edge Cases

The following rules must be considered during implementation.

### 15.1 Duplicate Reviews

A customer cannot create multiple reviews for the same product in one order.

The customer must edit their existing review instead.

### 15.2 Multiple Purchases

A customer can review the same product again if it was purchased in another eligible order.

### 15.3 Order Cancellation

Cancelled orders cannot be used to create new reviews.

### 15.4 Review Editing

Editing must preserve the original order association and verified-purchase status.

### 15.5 Review Moderation

A pending review must not affect the product rating.

A rejected or hidden review must not appear publicly.

### 15.6 Media Removal

Removing media from a review must also remove its association with the review. Physical object deletion should be handled safely to avoid deleting objects still referenced elsewhere.

### 15.7 Product Availability

A product becoming inactive, archived or unavailable must not automatically delete its existing reviews.

Existing review history should be preserved.

### 15.8 Helpful Voting

A customer cannot vote on their own review or submit duplicate votes.

### 15.9 Concurrent Operations

The backend must protect against duplicate review submissions, duplicate votes and inconsistent rating aggregates when multiple requests happen concurrently.

### 15.10 Review Updates and Moderation

Edited content must be re-evaluated by moderation checks. The technical design must determine how an existing published review is handled while a modified version awaits moderation.

# 16. Security and Data Integrity

The system must implement:

- Server-side review eligibility validation.
- Server-side ownership validation.
- Organization-level authorization.
- Database uniqueness constraints.
- Media upload authorization.
- File type and size validation.
- Rich-text sanitization.
- Protection against duplicate submissions.
- Rate limiting for review submissions and helpful votes.
- Audit logging for moderation operations.

Customers must never be able to change their own review status or assign themselves verified-purchase status.

# 17. Acceptance Criteria

The initial release is considered complete when the following conditions are satisfied.

### Review Submission

- [ ] Authenticated customers can submit a 1–5-star rating.
- [ ] Title and comment are optional.
- [ ] Lightweight rich-text formatting works correctly.
- [ ] Only eligible verified purchasers can submit reviews.
- [ ] Customers can attach up to five images.
- [ ] Customers can attach up to two videos.
- [ ] Video uploads are restricted to 25 MB per file.
- [ ] Invalid media uploads are rejected.
- [ ] Duplicate reviews for the same product and order are prevented.

### Review Management

- [ ] Customers can edit their own reviews.
- [ ] Customers cannot edit another customer's review.
- [ ] Review creation timestamps are preserved.
- [ ] Edited content undergoes moderation checks.
- [ ] Verified-purchase status is preserved.

### Helpful Voting

- [ ] Customers can mark reviews as helpful.
- [ ] Duplicate votes are prevented.
- [ ] Customers can remove their votes.
- [ ] Customers cannot vote on their own reviews.

### Moderation

- [ ] Eligible reviews are automatically published when checks pass.
- [ ] Suspicious reviews enter PENDING.
- [ ] MASTER can moderate all reviews.
- [ ] ADMIN can moderate within authorized organization scope.
- [ ] STAFF cannot access moderation actions.
- [ ] Administrators can approve, reject, hide and restore reviews.
- [ ] Moderation history is retained.

### Product Ratings

- [ ] Published reviews contribute to aggregate ratings.
- [ ] Pending, rejected and hidden reviews are excluded.
- [ ] Rating distribution is accurate.
- [ ] Product variants share the parent product's rating.
- [ ] Aggregate values remain consistent after review modifications.

### Storefront

- [ ] Product pages display average ratings.
- [ ] Product pages display review counts.
- [ ] Reviews display verified-purchase indicators.
- [ ] Images and videos are displayed correctly.
- [ ] Sorting works.
- [ ] Rating and media filters work.
- [ ] Customers can access their review management interface.

### Security

- [ ] Review ownership is validated.
- [ ] Purchase eligibility is validated server-side.
- [ ] Organization boundaries are enforced.
- [ ] Unauthorized moderation is prevented.
- [ ] Upload limits are enforced server-side.
- [ ] Review content is sanitized.

# 18. External References and Industry Cross-Reference

The proposed system takes inspiration from established e-commerce review implementations.

**WooCommerce**

- Verified-owner labels.
- Restrictions on reviews to verified purchasers.
- Required star ratings.
- Review moderation and management.

Documentation: https://woocommerce.com/document/product-reviews/

**Shopify Shop**

- Verified-purchase eligibility.
- 1–5-star ratings.
- One review per product per purchase.
- Content eligibility checks.
- Review publication policies.

Documentation: https://help.shopify.com/en/manual/online-sales-channels/shop/product-reviews

**BIS IS 19000:2022 — Online Consumer Reviews**

Indian Standard covering principles and requirements for collecting, moderating and publishing online consumer reviews.

Relevant principles include integrity, accuracy, privacy, security, transparency, accessibility and responsiveness.

Reference: https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1882828&lang=2&reg=48

These references are design inputs, not a claim that this PRD establishes compliance with the complete BIS standard. A separate compliance review should be conducted before claiming conformity.

---

# 19. Final Scope Summary

| Area                             | Initial release |
| -------------------------------- | --------------- |
| Five-star ratings                | Included        |
| Optional title                   | Included        |
| Optional comment                 | Included        |
| Lightweight rich-text editor     | Included        |
| Images (maximum 5)               | Included        |
| Videos (maximum 2, 25 MB each)   | Included        |
| Verified purchases               | Included        |
| One review per product per order | Included        |
| Review editing                   | Included        |
| Helpful voting                   | Included        |
| Automatic moderation             | Included        |
| Master/Admin moderation          | Included        |
| Product-level aggregate ratings  | Included        |
| Rating distribution              | Included        |
| Review sorting                   | Included        |
| Review filtering                 | Included        |
| Customer review management       | Included        |
| Review reporting                 | Phase 2         |
| Organization replies             | Phase 2         |
| Review analytics                 | Phase 2         |
| Automated review requests        | Phase 2         |

**Final Product Decision:**

Timmbr will implement a verified-purchase, product-level review system with ratings, optional written feedback, customer-uploaded images and videos, helpful voting, automatic publication and platform-controlled moderation.

The system will prioritize authentic customer experiences, transparent ratings and reliable review management across Timmbr's multi-organization architecture.

**Document status:** Product scope established. Ready for detailed technical design and implementation planning.
