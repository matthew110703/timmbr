# Product Catalog: complete technical reference

> **Scope:** everything built for the storefront product catalog, across all three repos:
>
> - product listing pages (PLP): filters, sort, pagination, mobile filter drawer;
> - header search: recent searches and live product suggestions;
> - product detail page (PDP): gallery, variants, add to cart, wishlist, recently viewed, similar products;
> - the cart, wishlist and snackbar plumbing behind them.
>
> **Repos:** `timmbr-core` (NestJS API), `timmbr-ds` (design system), `timmbr-storefront` (Next.js 16 multi-zone).
>
> **Status:** all code is uncommitted (staged/unstaged/untracked) on top of core `21e188c`, DS `b41f048` and storefront `3a12b2f`.

---

## Contents

1. [The big picture](#1-the-big-picture)
2. [timmbr-core](#2-timmbr-core)
   - 2.1 [What changed, by area](#21-what-changed-by-area)
   - 2.2 [Database: new tables, columns, indexes](#22-database-new-tables-columns-indexes)
   - 2.3 [The ProductListing read model and its triggers](#23-the-productlisting-read-model-and-its-triggers)
   - 2.4 [Migrations, one by one](#24-migrations-one-by-one)
   - 2.5 [Catalog module (`src/catalog`)](#25-catalog-module-srccatalog)
   - 2.6 [API reference](#26-api-reference)
   - 2.7 [Listing SQL explained](#27-listing-sql-explained)
   - 2.8 [Search](#28-search)
   - 2.9 [Product detail payload](#29-product-detail-payload)
   - 2.10 [Cart changes](#210-cart-changes)
   - 2.11 [Attribute vocabulary (filters)](#211-attribute-vocabulary-filters)
   - 2.12 [Category, orders, throttling, Redis](#212-category-orders-throttling-redis)
   - 2.13 [Caching in core](#213-caching-in-core)
   - 2.14 [Scripts](#214-scripts)
   - 2.15 [Tests](#215-tests)
3. [timmbr-ds](#3-timmbr-ds)
   - 3.1 [What changed](#31-what-changed)
   - 3.2 [@timmbr/utils: listing-state](#32-timmbrutils-listing-state)
   - 3.3 [@timmbr/hooks](#33-timmbrhooks)
   - 3.4 [@timmbr/auth: cart store](#34-timmbrauth-cart-store)
   - 3.5 [@timmbr/ui: listing components](#35-timmbrui-listing-components)
   - 3.6 [@timmbr/ui: NavHeader search](#36-timmbrui-navheader-search)
   - 3.7 [@timmbr/ui: product page components](#37-timmbrui-product-page-components)
   - 3.8 [@timmbr/ui: Snackbar and Toast](#38-timmbrui-snackbar-and-toast)
   - 3.9 [Changes to existing components](#39-changes-to-existing-components)
   - 3.10 [Icons, theme compliance, tests, changesets](#310-icons-theme-compliance-tests-changesets)
4. [timmbr-storefront](#4-timmbr-storefront)
   - 4.1 [What changed, by zone](#41-what-changed-by-zone)
   - 4.2 [Routing and multi-zone rules](#42-routing-and-multi-zone-rules)
   - 4.3 [Data layer and caching](#43-data-layer-and-caching)
   - 4.4 [Listing pages](#44-listing-pages)
   - 4.5 [Header search](#45-header-search)
   - 4.6 [Product detail page](#46-product-detail-page)
   - 4.7 [Cart, wishlist, snackbars](#47-cart-wishlist-snackbars)
   - 4.8 [Shell BFF: guest cart cookie and merge](#48-shell-bff-guest-cart-cookie-and-merge)
   - 4.9 [SEO](#49-seo)
   - 4.10 [Tests](#410-tests)
5. [End-to-end flows](#5-end-to-end-flows)
6. [Caching: every layer in one place](#6-caching-every-layer-in-one-place)
7. [Compromises, limits and things to know](#7-compromises-limits-and-things-to-know)
8. [Release and deployment checklist](#8-release-and-deployment-checklist)

---

## 1. The big picture

**The problem.** Before this work, core could not power a real shop:

- no filters with counts, no sort, no price range, no search;
- no product page with images and variant options;
- a cart that accepted any quantity.

**The solution has four parts:**

1. **A read model.** A flat table `ProductListing` holds one row per sellable product, already joined and shaped for listing pages. Postgres triggers keep it in sync automatically.
2. **A new `catalog` module.** It serves listing pages, filter counts, search suggestions and product pages from that read model, cached in Redis.
3. **New DS building blocks.** Filters, a gallery, an option picker, a quantity stepper, a stock meter, a snackbar, a cart store, and hooks for search and URL state.
4. **The storefront pages.** These live in the **catalog zone**. The shell (BFF) gets guest cart support so signed-out shoppers can add to cart.

```mermaid
flowchart LR
  subgraph Browser
    U[Shopper]
  end
  subgraph Storefront["timmbr-storefront (Next.js zones behind the shell)"]
    SH[shell zone<br/>/ , /api/auth, /api/core BFF]
    CA[catalog zone<br/>/products, /category, /products/:slug]
    AC[account zone<br/>/account]
  end
  subgraph Core["timmbr-core (NestJS)"]
    CAT[catalog module<br/>listing · facets · suggest · product]
    CART[cart module]
    WL[wishlist module]
    RC[(Redis cache)]
    DB[(Postgres<br/>Product, Variant, Inventory… <br/>+ ProductListing read model)]
  end
  U -->|HTML pages| SH
  SH -->|rewrites /products*, /category*| CA
  SH -->|rewrites /account*| AC
  CA -->|server fetch + x-internal-key| CAT
  U -->|browser fetch /api/core/*| SH
  SH -->|cookie-carrying proxy| CART
  SH --> WL
  CAT --> RC
  CAT --> DB
  CART --> DB
  CART --> RC
```

**Golden rules that run through everything:**

- **Product and the other tables stay the source of truth.** `ProductListing` is a copy. The app never writes to it; triggers do.
- **The URL is the state.** Filters, sort, page, search and variant all live in the URL, so every page can be shared and indexed.
- **Server pages fetch once.** Core is the cache (Redis), so the storefront fetches with `no-store`.
- **Never trust the page for money or stock.** The cart re-checks price and stock live; pages may lag by up to 60s.

---

## 2. timmbr-core

### 2.1 What changed, by area

| Area                       | Files                                                                 | What                                                                                                                    |
| -------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Prisma schema              | `prisma/models/catalog/*.prisma`, `order/order_item.prisma`           | New `AttributeOption`, `AttributeValueOption` and `ProductListing`; new attribute fields; global category slug; indexes |
| Migrations                 | 7 new folders, `20261012120000` to `20261013130000`                   | Schema, refresh function, 17 triggers, indexes, backfills                                                               |
| Catalog module (new)       | `src/catalog/**`                                                      | 4 public endpoints, SQL builder, caching, product detail                                                                |
| Cart                       | `src/cart/**`                                                         | Stock check, per-item limit, merge capping, `GET /cart/count`                                                           |
| Attributes                 | `src/product/attribute/**`                                            | Filter vocabulary rules, option CRUD, option resolution                                                                 |
| Product                    | `product.controller.ts`, `product.repository.ts`, `product.module.ts` | `/products/filters` deprecated; one price rule                                                                          |
| Category                   | `src/category/**`                                                     | `getListingContext`, unique slugs, cycle guard                                                                          |
| Orders / payment / webhook | `order.service.ts`, `payment.service.ts`, `webhook.service.ts`        | Inventory locked in sorted order (deadlock fix)                                                                         |
| Common                     | decorators, guards, exceptions, helpers                               | `@TrustedUnthrottled`, throttler skip, new exceptions, `byVariantId`                                                    |
| Redis                      | `redis.service.ts`                                                    | `getJson` / `setJson`                                                                                                   |
| Scripts                    | `prisma/*.ts`, `package.json`                                         | Demo seed, rebuild, verify, scenarios, oracle, explain                                                                  |

**Global API conventions (unchanged, but good to know):**

- Every route is `/api/v1/...`.
- Success envelope: `{ success: true, statusCode, code, message, path, method, timestamp, data }`.
- Error envelope: `{ success: false, statusCode, code, message, errors?, details? }`. `code` and `details` come from the custom exception.
- The global `ValidationPipe` uses `whitelist + forbidNonWhitelisted + transform + enableImplicitConversion`. **An unknown query parameter is a 400.** The storefront only forwards known parameters, so tracking parameters such as `utm_*` never reach core (see [§7](#7-compromises-limits-and-things-to-know)).

---

### 2.2 Database: new tables, columns, indexes

```mermaid
erDiagram
  Product ||--o| ProductListing : "copied into (trigger)"
  Product ||--o{ ProductVariant : has
  Product ||--o{ ProductImage : has
  ProductVariant ||--o| Inventory : has
  ProductVariant ||--o{ ProductImage : "variant photos (variantId)"
  Product ||--o{ AttributeValue : "product-scope"
  ProductVariant ||--o{ AttributeValue : "variant-scope"
  AttributeDefinition ||--o{ AttributeValue : defines
  AttributeDefinition ||--o{ AttributeOption : "allowed values"
  AttributeValue ||--o{ AttributeValueOption : "means"
  AttributeOption ||--o{ AttributeValueOption : "linked by"
  Category ||--o{ Product : contains
  Brand ||--o{ Product : makes

  ProductListing {
    string productId PK
    string slug
    string title
    string brandId
    string brandName
    string searchText "lower(title + brand)"
    string defaultVariantId
    string categoryId
    string_array categoryPath "category + all ancestors"
    decimal price
    decimal compareAtPrice
    string currency
    int discountPct
    bool hasMultipleVariants
    bool inStock
    string coverImageKey
    string coverAlt
    int_array optionCodes "AttributeOption.code values"
    datetime createdAt
    datetime refreshedAt
  }
  AttributeOption {
    string id PK
    int code UK "compact id (SERIAL)"
    string definitionId FK
    string label
    string slug "URL value, immutable"
    string swatchHex
    int sortOrder
  }
  AttributeValueOption {
    string attributeValueId PK
    string optionId PK
  }
  AttributeDefinition {
    string key "URL key, immutable, global only"
    enum displayType "CHECKBOX|SWATCH|TOGGLE"
    int filterOrder
  }
```

#### Schema changes

| Model / enum                 | Change                                                                                                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enum AttributeType`         | New `BOOLEAN` (yes/no attributes such as Fast Delivery and Clearance)                                                                                                  |
| `enum FilterDisplay` (new)   | `CHECKBOX \| SWATCH \| TOGGLE`: how a filter shows in the storefront                                                                                                   |
| `AttributeDefinition`        | New `key String?` (URL key, immutable once set), `displayType @default(CHECKBOX)`, `filterOrder Int @default(0)`, `options` relation, `@@index([productId])`           |
| `AttributeOption` (new)      | `id`, `code Int @unique @default(autoincrement())`, `definitionId` (Cascade), `label`, `slug`, `swatchHex?`, `sortOrder`, timestamps; `@@unique([definitionId, slug])` |
| `AttributeValueOption` (new) | Join table `@@id([attributeValueId, optionId])`, `@@index([optionId])`. The value side cascades; the option side is **Restrict**, so an option in use can't be deleted |
| `AttributeValue`             | Product and variant FKs now `onDelete: Cascade`; `options` relation; indexes on `definitionId`, `productId`, `variantId`                                               |
| `Category`                   | `slug @unique` (globally unique; was unique per parent); `@@index([parentId])`                                                                                         |
| `Product`                    | `listing ProductListing?`; indexes `categoryId`, `brandId`, `status`                                                                                                   |
| `ProductImage`               | `@@index([productId, isPrimary, sortOrder])`, `@@index([variantId])`                                                                                                   |
| `ProductVariant`             | `@@index([productId, status])`                                                                                                                                         |
| `InventoryTransaction`       | `@@index([inventoryId])`                                                                                                                                               |
| `OrderItem`                  | `@@index([productId])`, `@@index([variantId])`                                                                                                                         |
| `ProductListing` (new)       | The read model (columns in the diagram above)                                                                                                                          |

**SQL-only partial unique indexes.** Prisma can't express these:

- `ProductVariant_one_default_per_product ON ProductVariant(productId) WHERE "isDefault"`: at most one default variant per product.
- `AttributeDefinition_global_key_unique ON AttributeDefinition(key) WHERE productId IS NULL AND key IS NOT NULL`: one global attribute per key.

#### Indexes on `ProductListing`

| Index                                | Type                                                | Serves                                                   |
| ------------------------------------ | --------------------------------------------------- | -------------------------------------------------------- |
| `ProductListing_categoryPath_idx`    | GIN                                                 | "everything under Bedroom" (`categoryPath @> ARRAY[id]`) |
| `ProductListing_optionCodes_idx`     | GIN                                                 | "teak OR walnut" (`optionCodes && ARRAY[…]`)             |
| `ProductListing_searchText_trgm_idx` | GIN `gin_trgm_ops`                                  | `searchText LIKE '%teak%'`                               |
| `ProductListing_price_asc_idx`       | btree `(inStock DESC, price, productId)`            | price low to high                                        |
| `ProductListing_price_desc_idx`      | btree `(inStock DESC, price DESC, productId)`       | price high to low                                        |
| `ProductListing_newest_idx`          | btree `(inStock DESC, createdAt DESC, productId)`   | newest, and relevance without a search                   |
| `ProductListing_discount_idx`        | btree `(inStock DESC, discountPct DESC, productId)` | biggest discount                                         |
| `ProductListing_brandId_idx`         | btree                                               | brand filter                                             |

**Why every sort index starts with `inStock DESC`:** in-stock products always come first. The trailing `productId` makes the order stable, so pages never overlap or skip items.

---

### 2.3 The ProductListing read model and its triggers

**Why a read model?** One listing request asks something like "Living room, teak or walnut, King size, under ₹50,000, cheapest first, page 2, plus a count for every filter option". On the normal tables that means joining Product, Variant, Inventory, Images, Attributes, Options, Category and Brand on every request. `ProductListing` precomputes all of it: **one row per sellable product, no joins at read time.**

**Is it a search engine?** No. It's a Postgres table with good indexes; search is "every typed word appears in the title or brand" (see [§2.8](#28-search)). An external engine (Meilisearch, Typesense, Algolia) could later be fed from this same table.

**What counts as "listable" (gets a row):**

- the product is `ACTIVE`;
- it has at least one `ACTIVE` variant;
- its whole category path, up to the root, is `ACTIVE`;
- the default variant's currency is `INR`.

**How each column is computed** (`refresh_product_listing`):

| Column                                                    | Rule                                                                                                                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `price`, `compareAtPrice`, `currency`, `defaultVariantId` | From the **default variant**: the ACTIVE variant ordered `isDefault DESC, createdAt ASC, id`. The same rule is now used by `ProductMapper` and the PDP, so every page shows the same price. |
| `compareAtPrice`                                          | Kept only when it is greater than `price`, otherwise NULL                                                                                                                                   |
| `discountPct`                                             | `floor((compareAt − price) × 100 / compareAt)` when on sale, else 0                                                                                                                         |
| `hasMultipleVariants`                                     | More than one ACTIVE variant                                                                                                                                                                |
| `inStock`                                                 | Any ACTIVE variant has `quantity − reservedQuantity > 0`                                                                                                                                    |
| `coverImageKey`, `coverAlt`                               | First image ordered `isPrimary DESC, sortOrder, createdAt, id`                                                                                                                              |
| `categoryPath`                                            | Recursive walk up the parents (depth-limited to 10, so a cycle can't loop forever). Stored leaf first.                                                                                      |
| `brandId`, `brandName`                                    | Only if the brand is ACTIVE                                                                                                                                                                 |
| `searchText`                                              | `lower(trim(collapse_spaces(title + ' ' + brandName)))`                                                                                                                                     |
| `optionCodes`                                             | Distinct, sorted option codes from the product's attribute values and its ACTIVE variants' values                                                                                           |

#### The refresh function, step by step

```mermaid
flowchart TD
  A[refresh_product_listing ids] --> B{timmbr.listing_sync = 'off'?}
  B -- yes --> Z[return<br/>bulk seeds rebuild once at the end]
  B -- no --> C[dedupe + sort ids]
  C --> D{ids NULL or > 500?}
  D -- yes --> E[exclusive 'all' advisory lock 471100/0]
  D -- no --> F[shared 'all' lock + per-product locks 471101/hashtext id<br/>taken in sorted order]
  E --> G[one CTE statement - fresh snapshot after the locks]
  F --> G
  G --> H[walk: category paths, all-active check]
  H --> I[src: compute one row per listable product]
  I --> J[UPDATE rows only where something IS DISTINCT FROM]
  J --> K[INSERT missing rows]
  K --> L[DELETE rows in scope that are no longer listable]
```

- **Advisory locks prevent lost updates.** Without them, two simultaneous writes to the same product (say a price edit and a sell-out) could each compute a row from an old snapshot, and the last one to finish would overwrite the other. Locks are taken in sorted order, so two refreshes can't deadlock.
- **`IS DISTINCT FROM`:** unchanged rows aren't rewritten, so there is no write churn and no row-lock contention.
- **`timmbr.listing_sync = off`:** a transaction-local switch (`set_config(..., true)`). Bulk seeds turn it off, insert thousands of rows, then call `refresh_product_listing(NULL)` once.

#### The 17 triggers

All are statement-level with transition tables (`REFERENCING NEW TABLE / OLD TABLE`), so a bulk update of 1,000 variants refreshes each product once, not 1,000 times. Postgres only allows transition tables on single-event triggers, which is why each table has one trigger per event.

| #     | Trigger                             | Fires on                                           | Products refreshed                                      |
| ----- | ----------------------------------- | -------------------------------------------------- | ------------------------------------------------------- |
| 1–2   | `listing_product_ins/upd`           | Product INSERT / UPDATE                            | the product (old and new ids)                           |
| 3–5   | `listing_variant_ins/upd/del`       | ProductVariant                                     | the variant's product                                   |
| 6–8   | `listing_image_ins/upd/del`         | ProductImage                                       | the image's product                                     |
| 9–11  | `listing_attr_value_ins/upd/del`    | AttributeValue                                     | `productId`, or the variant's product                   |
| 12–13 | `listing_attr_value_option_ins/del` | AttributeValueOption                               | the owning product                                      |
| 14    | `listing_brand_upd`                 | Brand UPDATE where name or status changed          | all products of that brand                              |
| 15    | `listing_category_upd`              | Category UPDATE where `parentId` or status changed | all products in that category **and its whole subtree** |
| 16    | `listing_inventory_upd`             | Inventory UPDATE, **row-level with WHEN**          | the variant's product, **only when stock crosses zero** |
| 17    | `listing_inventory_ins`             | Inventory INSERT, WHEN in stock                    | the variant's product                                   |

**The inventory hot path:**

```sql
WHEN ((OLD.quantity - OLD."reservedQuantity" > 0) IS DISTINCT FROM (NEW.quantity - NEW."reservedQuantity" > 0)
      OR OLD."variantId" IS DISTINCT FROM NEW."variantId")
```

Ordinary reservations and sales (10 → 9 → 8) never touch the listing. Only in-stock ↔ out-of-stock transitions do, which keeps checkout fast.

**Deletes without their own trigger:**

- **Product delete:** the listing row goes through the FK cascade.
- **Brand delete:** sets `Product.brandId = NULL`, which fires the Product trigger.
- **Category delete:** blocked by products (Restrict).
- **Option delete:** blocked while in use (Restrict).

```mermaid
sequenceDiagram
  participant Admin as Admin / order / webhook / seed
  participant PG as Postgres
  participant T as trigger
  participant F as refresh_product_listing
  participant PL as ProductListing
  Admin->>PG: UPDATE "ProductVariant" SET price=…
  PG->>T: AFTER UPDATE (transition tables)
  T->>F: refresh(distinct productIds)
  F->>F: advisory locks (sorted)
  F->>PL: UPDATE/INSERT/DELETE only what changed
  Note over Admin,PL: all inside the writer's own transaction:<br/>the read model is never stale relative to the DB
```

---

### 2.4 Migrations, one by one

**Why seven?** Prisma migrations are permanent history: once applied, you add a new one, you never edit one. The work happened in stages, and the dev DB already had the earlier stages when later features were added.

| Migration                                  | Purpose                                    | Details                                                                                                                                                                                                                                  |
| ------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261012120000_reconcile_attribute_drift` | Make history match reality without a reset | Some DBs had indexes and FK rules no migration created. Every statement is idempotent (see below).                                                                                                                                       |
| `20261012121000_plp_catalog_schema`        | The main schema                            | See the steps below.                                                                                                                                                                                                                     |
| `20261012122000_product_listing_sync`      | Keep the read model in sync                | `refresh_product_listing(text[])`, 7 trigger functions and 17 triggers, then a backfill `SELECT refresh_product_listing(NULL)`.                                                                                                          |
| `20261012123000_listing_option_codes`      | Faster facet counting                      | `AttributeOption.code SERIAL` (unique). `ProductListing.optionIds text[]` is replaced by `optionCodes int[]` with a GIN index. Int arrays are about 5× smaller and much faster to unnest and count. The function is redefined; backfill. |
| `20261012124000_missing_fk_indexes`        | Avoid full scans on deletes                | `InventoryTransaction(inventoryId)`, `OrderItem(productId)`, `OrderItem(variantId)`, `ProductImage(variantId)`.                                                                                                                          |
| `20261013120000_listing_search_text`       | Word-by-word search on title + brand       | Drops `ProductListing_title_trgm_idx`. Adds `searchText TEXT NOT NULL DEFAULT ''` with trigram GIN `ProductListing_searchText_trgm_idx`. Function redefined; backfill.                                                                   |
| `20261013130000_listing_default_variant`   | Wishlist heart on cards                    | Adds `defaultVariantId TEXT`. The `dv` lateral selects `v.id`. Function redefined; backfill.                                                                                                                                             |

**Reconcile migration (`20261012120000`):**

- recreates the `AttributeValue` product and variant FKs as `ON DELETE CASCADE`;
- re-adds the CHECK `AttributeValue_target_check`: exactly one of `productId` or `variantId` is set;
- `CREATE INDEX IF NOT EXISTS` for the attribute indexes;
- drops unused `scope` and `isFilterable` indexes.

**Main schema migration (`20261012121000`), in order:**

1. `CREATE EXTENSION pg_trgm`.
2. Enums and the new attribute columns.
3. Tables `AttributeOption`, `AttributeValueOption` and `ProductListing`.
4. **Category slugs become globally unique.** The migration renames duplicates to `slug-<first 8 chars of id>`; the oldest row keeps the plain slug.
5. Fixes multiple default variants per product (keeps the oldest), then adds the partial unique index.
6. Global attribute key partial unique index.
7. Turns off `isFilterable` on product-specific definitions (only global attributes may filter).
8. All the listing and FK indexes.

The refresh function appears in three migrations. **The newest definition (`20261013130000`) is the live one.**

---

### 2.5 Catalog module (`src/catalog`)

```
src/catalog/
├── catalog.module.ts            imports CategoryModule, MediaModule
├── catalog.routes.ts            LISTING, LISTING_FACETS, SEARCH_SUGGEST, PRODUCT
├── catalog.controller.ts        4 public GET endpoints (@Public, @TrustedUnthrottled)
├── catalog-cache.ts             Redis read-through cache + single-flight (shared)
├── facet-catalog.service.ts     filter vocabulary in memory (60s)
├── listing.service.ts           request normalisation, cache keys, response assembly
├── listing.repository.ts        runs the SQL; vocabulary queries
├── listing.mapper.ts            rows → cards, facets, price slider
├── listing/
│   ├── listing.types.ts         constants (sorts, page sizes, limits) and types
│   ├── listing-query.builder.ts all listing SQL (page, aggregates, search, suggest)
│   ├── listing-filters.ts       parse/serialize the `filters` parameter
│   ├── search-terms.ts          search normalisation
│   └── price-range.ts           nice slider steps
├── product/
│   ├── product-detail.repository.ts   one Prisma query with everything the PDP needs
│   ├── product-detail.mapper.ts       option groups, stock buckets, specs, flags
│   └── product-detail.service.ts      cache + 404 rules
└── dto/
    ├── get-listing-query.dto.ts
    ├── listing-response.dto.ts
    ├── search-suggest-query.dto.ts
    └── product-detail-response.dto.ts
```

**Constants** (`listing.types.ts` and friends):

| Constant                                    | Value                                                | Meaning                                                             |
| ------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| `LISTING_SORTS`                             | `relevance, newest, price_asc, price_desc, discount` | allowed sorts                                                       |
| `DEFAULT_LISTING_SORT`                      | `relevance`                                          | newest first, or best match when searching                          |
| `LISTING_PAGE_SIZES`                        | `12, 24, 36, 48`                                     | divisible by 2, 3 and 4, so grids never end ragged                  |
| `DEFAULT_LISTING_PAGE_SIZE`                 | `24`                                                 |                                                                     |
| `MAX_LISTING_PAGE`                          | `1000`                                               |                                                                     |
| `BRAND_FILTER_KEY`                          | `brand`                                              | brand is a built-in filter, not an attribute                        |
| `MAX_FACET_OPTIONS`                         | `50`                                                 | large groups return the top 50 by count, plus every selected option |
| `SEARCH_SUGGEST_LIMIT`                      | `5`                                                  |                                                                     |
| `SUGGEST_CANDIDATES`                        | `200`                                                | suggest ranks at most 200 candidates                                |
| `FILTERS_MAX_LENGTH / GROUPS / VALUES`      | `1024 / 20 / 30`                                     | `filters` parameter limits                                          |
| `MIN_SEARCH_TERM_LENGTH / MAX_SEARCH_TERMS` | `2 / 6`                                              |                                                                     |
| `LOW_STOCK_THRESHOLD`                       | `5`                                                  | PDP "Only N left"                                                   |
| `MAX_ITEM_QUANTITY`                         | `10`                                                 | cart limit per variant                                              |
| `PRICE_STEPS`                               | `500, 1000, 2000, 5000, 10000`                       | slider steps; at most 50 stops                                      |

---

### 2.6 API reference

All four catalog endpoints are:

- `@Public()` (no login);
- `@TrustedUnthrottled()` (a trusted storefront server skips the rate limit);
- sent with `Cache-Control: public, max-age=30, s-maxage=60, stale-while-revalidate=120`.

#### `GET /api/v1/catalog/listing`

Products, filter counts, price range and category context for a listing page.

| Query param            | Type and rules                                                                                          | Default      |
| ---------------------- | ------------------------------------------------------------------------------------------------------- | ------------ |
| `category`             | slug `^[a-z0-9]+(?:-[a-z0-9]+)*$`, ≤120 chars                                                           | all products |
| `q`                    | string ≤100, trimmed, spaces collapsed                                                                  | —            |
| `filters`              | `key:v1,v2;key2:v` ≤1024 chars, ≤20 groups, ≤30 values per group, slugs only; `brand:<slug>` for brands | —            |
| `priceMin`, `priceMax` | integer 0–100,000,000; swapped if min > max                                                             | —            |
| `sort`                 | one of `LISTING_SORTS`                                                                                  | `relevance`  |
| `page`                 | 1–1000                                                                                                  | 1            |
| `limit`                | 12, 24, 36 or 48                                                                                        | 24           |

**Example**

```
GET /api/v1/catalog/listing?category=beds&filters=size:king-size;material:teak-wood,oak-wood&priceMin=20000&sort=price_asc
```

**Response `data`**

```jsonc
{
  "category": {                       // null without ?category
    "id": "…", "name": "Beds", "slug": "beds", "description": null,
    "breadcrumb": [{ "name": "Bedroom", "slug": "bedroom" }, { "name": "Beds", "slug": "beds" }],
    "children":   [{ "name": "King Size Beds", "slug": "king-size-beds", "logoUrl": null }]
  },
  "products": [{
    "id": "…", "slug": "demo-arden-teak-king-size-bed-3", "title": "Arden Teak King Size Bed",
    "brandName": "Oakline", "price": 24999, "compareAtPrice": 34999, "currency": "INR",
    "discountPct": 28, "hasMultipleVariants": true, "inStock": true,
    "defaultVariantId": "…",                       // what the card's heart saves
    "coverImage": { "url": "https://…r2.dev/…/hero.jpg", "alt": "…" }   // or null
  }],
  "total": 7, "page": 1, "limit": 24, "totalPages": 1,
  "facets": [{
    "key": "material", "label": "Material", "displayType": "CHECKBOX", "truncated": false,
    "options": [{ "value": "teak-wood", "label": "Teak Wood", "swatchHex": null, "count": 4, "selected": true }]
  }, { "key": "brand", "label": "Brand", "displayType": "CHECKBOX", "truncated": false, "options": [ … ] }],
  "price":   { "min": 14000, "max": 100000, "step": 2000, "selectedMin": 20000 },  // {0,0,0} when nothing matches
  "applied": { "filters": "material:oak-wood,teak-wood;size:king-size", "sort": "price_asc", "priceMin": 20000 }
}
```

**Facet rules:**

- **Counts:** the number of matching products if you ticked that option. A selected group's counts ignore that group's own selection, so ticking "Teak" still shows how many "Walnut" items exist.
- **Logic:** OR within a group, AND across groups.
- **Zero counts:** options with count 0 are still returned, and the UI shows them disabled. A whole group is hidden only when no option has a count above 0 and none is selected.
- **Order:** groups by `filterOrder`, then name; options by `sortOrder`, then label. **Brand is always last.**
- **Large groups** are capped at 50 options and marked `truncated: true`.
- **`applied`** is what core actually used: unknown keys and values are dropped, everything is in canonical order and the search is normalised. The storefront renders from `applied`, not from the raw URL.

**Errors**

| Case                                                           | Status | `code`                                               |
| -------------------------------------------------------------- | ------ | ---------------------------------------------------- |
| Bad `filters` syntax or limits                                 | 400    | `LISTING_FILTERS_INVALID` (message names the reason) |
| DTO validation (bad sort, page, limit, unknown parameter)      | 400    | validation                                           |
| Unknown or inactive category (or one under an inactive parent) | 404    | `CATEGORY_NOT_FOUND`                                 |

#### `GET /api/v1/catalog/listing/facets`

Same query parameters. Returns `{ total, facets, price, applied }`, with no products and no category. **Used for the mobile drawer's live "Show N results".**

#### `GET /api/v1/catalog/search/suggest?q=`

| Param          | Rules                                  |
| -------------- | -------------------------------------- |
| `q` (required) | string ≤100, trimmed, spaces collapsed |

- **Response:** `{ products: ListingProduct[] }`, at most 5.
- If the query has no usable word (empty, or only 1-letter words), it returns `{ products: [] }` **without touching the DB**.

#### `GET /api/v1/catalog/products/:slug`

The product page payload. The full shape and rules are in [§2.9](#29-product-detail-payload).

| Case                                                                                                       | Status | `code`              |
| ---------------------------------------------------------------------------------------------------------- | ------ | ------------------- |
| Malformed slug or longer than 200 chars, unknown, not ACTIVE, no ACTIVE variant, or category path inactive | 404    | `PRODUCT_NOT_FOUND` |

**404s are never cached**, so a product just activated shows up at once.

#### `GET /api/v1/cart/count` (new)

- `@OptionalAuth()`: uses the signed-in user's cart, or the guest cart from the `timmbr_guest_cart` cookie.
- **Response:** `{ count: number, items: [{ variantId, quantity }] }`.
- **Cheap:** no re-pricing and no product data. It powers the header badge and "1 in your cart" on product pages.

#### Cart endpoints (changed)

| Endpoint                                          | Change                                                                                               |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `POST /api/v1/cart/items` `{variantId, quantity}` | Checks that `(already in cart + quantity) ≤ min(free stock, 10)`                                     |
| `PATCH /api/v1/cart/items/:itemId` `{quantity}`   | When raising the quantity, checks that `quantity ≤ min(free stock, 10)`. Lowering is always allowed. |
| `POST /api/v1/cart/merge`                         | Merged lines are capped by stock; sold-out lines are skipped                                         |

| New error                     | Status | `code`                   | `details`       | Message                                                |
| ----------------------------- | ------ | ------------------------ | --------------- | ------------------------------------------------------ |
| `CartItemOutOfStockException` | 409    | `CART_ITEM_OUT_OF_STOCK` | `{ available }` | "Only 3 left in stock." / "This item is out of stock." |
| `CartQuantityLimitException`  | 409    | `CART_QUANTITY_LIMIT`    | `{ max: 10 }`   | "You can add up to 10 of this item."                   |

#### Admin: attribute options (new; roles ADMIN and MASTER)

| Method | Path                                              | Body                                                                                                                                                   | Response                           |
| ------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| GET    | `/api/v1/admin/attribute-definitions/:id/options` | —                                                                                                                                                      | options ordered `sortOrder, label` |
| POST   | `…/:id/options`                                   | `{ label (≤100), slug? (≤60, slug pattern; derived from label if omitted, immutable), swatchHex? (#RRGGBB, stored upper-case), sortOrder? (0–10000) }` | option, 201                        |
| PATCH  | `…/:id/options/:optionId`                         | `{ label?, swatchHex?: string \| null, sortOrder? }` (there is no slug field: slugs are immutable)                                                     | option                             |
| DELETE | `…/:id/options/:optionId`                         | —                                                                                                                                                      | `null`                             |

The option response is `{ id, definitionId, label, slug, swatchHex, sortOrder, createdAt, updatedAt }`.

| Error                                                               | Status | `code`                                      |
| ------------------------------------------------------------------- | ------ | ------------------------------------------- |
| Option missing, or belongs to another attribute                     | 400    | `ATTRIBUTE_OPTION_NOT_FOUND`                |
| Options on a product-specific, BOOLEAN or non-STRING/LIST attribute | 422    | `ATTRIBUTE_OPTIONS_NOT_SUPPORTED`           |
| Duplicate slug                                                      | 409    | `ATTRIBUTE_OPTION_ALREADY_EXISTS`           |
| Delete an option that is in use                                     | 409    | `ATTRIBUTE_OPTION_IN_USE` (gives the count) |

#### Admin: attribute definitions (changed)

- `POST` and `PATCH /api/v1/admin/attribute-definitions` accept `key?` (≤40, slug pattern), `displayType?` and `filterOrder?` (0–1000).
- The response includes `key`, `displayType` and `filterOrder`.
- The rules are in [§2.11](#211-attribute-vocabulary-filters).

#### Deprecated: `GET /api/v1/products/filters`

Still works, but sends `Deprecation: true` and `Link: </api/v1/catalog/listing/facets>; rel="successor-version"`. Nothing in the storefront calls it.

---

### 2.7 Listing SQL explained

All listing SQL reads **only** `ProductListing`, with no joins. Every value is a bound parameter. The builder is `src/catalog/listing/listing-query.builder.ts`.

**WHERE clause (`listingConditions`):**

```sql
"categoryPath" @> ARRAY[$categoryId]::text[]            -- category and all its subcategories
AND "searchText" LIKE '%teak%' ESCAPE '\'                -- one per search word
AND "searchText" LIKE '%bed%'  ESCAPE '\'
AND "price" >= $min AND "price" <= $max
AND "optionCodes" && $materialCodes::int[]               -- OR inside a group ("has any of")
AND "brandId" = ANY($brandIds::text[])                   -- AND across groups
```

**Sorts**, always `ORDER BY "inStock" DESC, <sort>, "productId" ASC`:

| sort                         | fragment                                                  |
| ---------------------------- | --------------------------------------------------------- |
| `price_asc` / `price_desc`   | `"price" ASC/DESC`                                        |
| `discount`                   | `"discountPct" DESC`                                      |
| `newest`                     | `"createdAt" DESC`                                        |
| `relevance` with a search    | `word_similarity(q, "searchText") DESC, "createdAt" DESC` |
| `relevance` without a search | `"createdAt" DESC`                                        |

**Two statements per listing request, run in parallel:**

1. **Page query:** the cards, `LIMIT/OFFSET`.
2. **Aggregate query:** the total, the price range and **every** facet count, in **one scan**:

```mermaid
flowchart TD
  A["base (MATERIALIZED):<br/>rows matching category + search<br/>+ one boolean flag per filter group (g0..gN)<br/>+ p_ok = price condition"] --> P["prefilter: keep rows failing at most ONE condition<br/>(sum of condition flags ≥ n − 1)"]
  P --> B["opt: unnest(optionCodes) ONCE<br/>count(*) FILTER (all flags)        → counts for unselected groups<br/>count(*) FILTER (all flags except gi) → counts for selected group i"]
  P --> C["b: GROUP BY brandId with the same FILTER trick"]
  P --> D["total = count(*) FILTER (all flags)<br/>price min/max FILTER (all group flags, ignoring price)"]
  B --> U["UNION ALL → rows (kind, grp, id, n, minp, maxp)"]
  C --> U
  D --> U
```

- **Why the prefilter:** a row that fails two conditions can't affect any count. The total needs no failures, a group's own counts allow only that group to fail, and the price bounds allow only price to fail. Dropping those rows early keeps requests with many filters cheap.
- **One `unnest` for everything:** each group's "ignore my own selection" count is just a different `FILTER` clause on the same grouping.
- **`MATERIALIZED`:** the base rows are computed once and reused.

**Measured performance** (`listing:explain` at 50,000 products, Neon):

- filtered, leaf-category and search queries: 1–35 ms in the DB;
- unfiltered "all products" counts: about 200 ms (cached for 5 minutes);
- suggest: 0.2–4.4 ms;
- API uncached: about 200 ms median; cached: about 37 ms.

---

### 2.8 Search

**Normalisation** (`toSearchQuery`):

- lowercase;
- split on whitespace;
- drop words shorter than 2 characters;
- de-duplicate, keeping the typed order;
- keep at most 6 words;
- join with single spaces.

For example, `"Teak  BED a"` becomes `"teak bed"`. A query with nothing left is treated as **no search**.

**Matching:** every word must appear somewhere in `searchText` (title + brand, lowercase):

```sql
"searchText" LIKE '%teak%' AND "searchText" LIKE '%bed%'
```

- **Index:** the trigram GIN index serves the `AND` of `LIKE` patterns.
- **Escaping:** `%`, `_` and `\` are escaped, so a search for `50%` is literal.

**Ranking:** `word_similarity(q, "searchText") DESC`, i.e. how closely the query matches a run of words.

**Suggest is optimised for common words.** "teak" can match thousands of rows, and scoring all of them took about 30 ms at 50k products. Suggest first takes the **200 newest in-stock matches straight off the index** (well under 1 ms), then ranks only those:

```sql
WITH candidates AS (
  SELECT …, "searchText", "createdAt" FROM "ProductListing"
  WHERE <every word LIKE>
  ORDER BY "inStock" DESC, "createdAt" DESC, "productId" LIMIT 200)
SELECT … FROM candidates
ORDER BY "inStock" DESC, word_similarity($q, "searchText") DESC, "createdAt" DESC, "productId" LIMIT 5
```

**What search does not do:** typo tolerance, synonyms, stemming ("beds" vs "bed" only works because "bed" is inside "beds"), popularity, or category and description text. These were deliberate MVP choices.

---

### 2.9 Product detail payload

`GET /api/v1/catalog/products/:slug`, built by `product-detail.{repository,mapper,service}.ts`:

```jsonc
{
  "id": "…", "slug": "koto-boucle-curved-accent-chair", "title": "Koto Bouclé Curved Accent Chair",
  "shortDescription": "…", "description": "…",
  "brand": { "name": "Timmbr Studio", "slug": "timmbr-studio" },        // null if none/inactive
  "breadcrumb": [{ "name": "Living Room", "slug": "living-room" }, { "name": "Chairs", "slug": "chairs" }],
  "categorySlug": "chairs",
  "images": [
    { "url": "…/oatmeal-hero.jpg", "alt": "…", "variantId": "<oatmeal variant>" },  // variant photo
    { "url": "…/back-curve.jpg",   "alt": "…", "variantId": null }                  // shared photo
  ],
  "optionGroups": [
    { "key": "color-finish", "name": "Color / Finish", "display": "PILL",
      "options": [{ "value": "oatmeal-cream", "label": "Oatmeal Cream", "swatchHex": null }, … ] },
    { "key": "upholstery", "name": "Upholstery", "display": "PILL", "options": [ … ] }
  ],
  "variants": [{
    "id": "…", "sku": "CHR-KOTO-BOU-OAT", "price": 24999, "compareAtPrice": 29000, "discountPct": 13,
    "currency": "INR", "isDefault": true,
    "options": { "color-finish": "oatmeal-cream", "upholstery": "textured-boucle" },
    "stock": "IN_STOCK",          // IN_STOCK | LOW_STOCK (1–5) | OUT_OF_STOCK
    "available": 10                // units addable now = min(free stock, 10)
  }],
  "defaultVariantId": "…",
  "specs": [{ "label": "Frame Construction", "value": "FSC-Certified Solid Beechwood" }, { "label": "Weight Capacity", "value": "150 kg" }],
  "flags": { "fastDelivery": false, "clearance": false }
}
```

**Mapper rules:**

- **Option groups** come from **VARIANT-scope** attributes only.
  - **Key:** a global attribute uses its `key` (e.g. `finish`); a product-specific one uses its slugified name (e.g. `color-finish`). So products that only have private attributes (the original seed products) still get variant pickers.
  - **Option value:** the linked option's slug, or the slugified free-text value.
  - **Display:** `SWATCH` when the definition's `displayType` is SWATCH, otherwise `PILL`.
  - **Order:** groups by `filterOrder`, then name; options by option `sortOrder`, then first appearance.
- **Variants:** ACTIVE only, ordered default first, then oldest. `defaultVariantId = variants[0].id`.
- **Stock:** bucketed from free stock (uncapped). `available` is capped at 10.
- **Specs:** PRODUCT-scope attributes as `{label, value}`.
  - Option labels are joined with ", ".
  - LIST values are joined with ", ".
  - Booleans become Yes/No.
  - The unit is appended (e.g. "150 kg").
- **Flags:** the global BOOLEAN attributes `fast-delivery` and `clearance` become `flags` instead of spec rows.
- **Images:** ordered `isPrimary DESC, sortOrder, createdAt`. `alt` falls back to the title. `variantId` marks variant-specific photos.

---

### 2.10 Cart changes

**Helpers** (`cart.helper.ts`):

```ts
freeStock(inv)       = inv ? max(0, quantity − reservedQuantity) : 0
maxLineQuantity(inv) = min(freeStock(inv), 10)
```

**`assertLineQuantity(quantity, inventory)`** (`cart.service.ts`):

```mermaid
flowchart TD
  A[requested line quantity] --> B{"≤ min(free stock, 10)?"}
  B -- yes --> OK[allowed]
  B -- no --> C{"free stock < 10?"}
  C -- yes --> E1["409 CART_ITEM_OUT_OF_STOCK<br/>details.available = free stock"]
  C -- no --> E2["409 CART_QUANTITY_LIMIT<br/>details.max = 10"]
```

**Where the check runs:**

- **Add:** checks _what's already in the cart plus the new quantity_, for guest and signed-in carts.
- **Update:** checks only when raising the quantity.
- **Merge** (guest → account at sign-in):
  - `cap = max(maxLineQuantity, quantity the account already had)`, so an existing line is never shrunk;
  - new lines are capped at the free stock, and skipped when sold out.

**Adding to the cart never reserves stock;** only creating an order does. This is the industry norm: carts are wishes, orders are commitments.

**`getCount`:**

- signed in: `cartRepository.findActiveLines(userId)`;
- guest: the Redis guest cart (`cart:guest:<uuid>`);
- returns `{ count, items }`.

---

### 2.11 Attribute vocabulary (filters)

**Before:** every product had private free-text attributes ("Teak", "teak wood"…), so filtering and counting were impossible.

**Now:**

- **Global definitions** (`productId = null`) can be filters, with a `key`, a `displayType` and a `filterOrder`.
- **`AttributeOption`** is the allowed list of values for a definition.
- **`AttributeValueOption`** links a product's value to the option(s) it means.

**Definition rules** (`AttributeDefinitionService`, 422 `ATTRIBUTE_FILTER_RULE_VIOLATION` unless noted):

- **Keys:**
  - only global attributes can have a filter `key`;
  - the key is lowercase letters, digits and single hyphens;
  - these are reserved: `brand, category, filters, limit, page, price, priceMax, priceMin, q, sort`;
  - a duplicate key is 409 `ATTRIBUTE_KEY_ALREADY_EXISTS`;
  - **a key is immutable once set**, because storefront URLs use it (409 `ATTRIBUTE_KEY_IMMUTABLE`).
- **`isFilterable` requires:** a global definition, a key, and type STRING, LIST or BOOLEAN.
- **At most one filterable VARIANT-scope attribute** (Finish). Variant options are merged per product in the read model, so two variant filters could match on two _different_ variants (walnut on one variant, king on another).
- **A global BOOLEAN** definition automatically gets one option, `yes / Yes`.

**Assigning values** (`AttributeValueService.toStoredValue`):

- **Matching:** each value must match an option by slug, slugified input, or case-insensitive label. Otherwise 400 `ATTRIBUTE_OPTION_NOT_FOUND` ("… is not an allowed option").
- **Stored text:**
  - STRING stores the option's canonical label;
  - LIST stores the JSON array of labels;
  - BOOLEAN `true` links the `yes` option.
- **Atomic:** the value and its option links are written in one Prisma create.
- **Product-specific** attributes stay free text: no options, no filters, shown as specs or variant options only.

**Seeded vocabulary** (`db:seed:plp`):

| key           | name           | type    | scope       | display  | order | options                                                                                           |
| ------------- | -------------- | ------- | ----------- | -------- | ----- | ------------------------------------------------------------------------------------------------- |
| fast-delivery | Fast Delivery  | BOOLEAN | PRODUCT     | TOGGLE   | 1     | yes                                                                                               |
| clearance     | Clearance Sale | BOOLEAN | PRODUCT     | TOGGLE   | 2     | yes                                                                                               |
| material      | Material       | STRING  | PRODUCT     | CHECKBOX | 10    | Sheesham Wood, Teak Wood, Mango Wood, Oak Wood, Ash Wood, Engineered Wood, Fabric, Leather        |
| size          | Size           | STRING  | PRODUCT     | CHECKBOX | 20    | King Size, Queen Size, Single Size, 2 Seater, 3 Seater, L-Shape                                   |
| storage       | Storage        | STRING  | PRODUCT     | CHECKBOX | 30    | With Storage, Without Storage                                                                     |
| storage-type  | Storage Type   | STRING  | PRODUCT     | CHECKBOX | 40    | Hydraulic, Box, Drawer Storage                                                                    |
| finish        | Finish         | STRING  | **VARIANT** | SWATCH   | 50    | Walnut #5C3A21, Honey #B5753A, Teak #8B5A2B, Natural #D9B98B, White #E9E4DC, Frosty White #F7F6F2 |
| style         | Style          | STRING  | PRODUCT     | CHECKBOX | 60    | Modern, Traditional, Mid-Century, Scandinavian                                                    |

---

### 2.12 Category, orders, throttling, Redis

**Category** (`category.service.ts`):

- **`getListingContext(slug)`:**
  - returns `{ id, name, slug, description, breadcrumb (root → self), children (active) }`;
  - reads from an in-process flat copy of all categories (60s TTL);
  - re-reads the DB once before a 404, so a category created a moment ago is found;
  - an inactive ancestor gives a 404.
- **Unique slugs on create:** `beds`, then `beds-2`, `beds-3`… Renames keep the slug.
- **Cycle guard:** moving a category under its own descendant is 400 `CATEGORY_CYCLE`.

**Orders, payments, webhooks:** inventory rows are now locked in **sorted `variantId` order** (`byVariantId`, `compareIds`). Two simultaneous orders for the same items used to be able to deadlock.

**Throttling** (`@TrustedUnthrottled` + `AppThrottlerGuard.shouldSkip`):

- **The problem:** every shopper's page load comes from the same catalog zone server, so the per-IP limit (100/min) would have throttled the whole shop.
- **The fix:** the zone sends `x-internal-key`, compared timing-safely against `CORE_INTERNAL_KEY`. Trusted requests skip throttling on routes marked `@TrustedUnthrottled`, which is only the catalog controller.
- **Everyone else** calling core directly is still rate-limited.

**Redis service:**

- `getJson<T>(key)`: returns null when the key is missing or the JSON is bad;
- `setJson(key, ttlSeconds, value)`: uses `SETEX`.

---

### 2.13 Caching in core

```mermaid
flowchart LR
  R[request] --> N["normalise<br/>sorted groups/values, unknown dropped,<br/>search lowercased, defaults removed"]
  N --> K["key = listing:v2:sha1(normalised)"]
  K --> IF{"in-flight<br/>for key?"}
  IF -- yes --> W[await the same promise]
  IF -- no --> RD{Redis hit?}
  RD -- yes --> H[return cached]
  RD -- "no / Redis down" --> DB[run SQL once]
  DB --> S["SETEX key ttl<br/>(errors only logged)"]
  S --> H2[return]
```

| What                                                | Where          | Key                               | TTL                                |
| --------------------------------------------------- | -------------- | --------------------------------- | ---------------------------------- |
| Filtered listing (filters, price or search)         | Redis          | `listing:v2:<sha1>`               | 60s                                |
| Unfiltered listing (category or all, any page/sort) | Redis          | `listing:v2:<sha1>`               | **300s**                           |
| Facets (mobile drawer)                              | Redis          | `facets:v2:<sha1>`                | 60s / 300s                         |
| Search suggest                                      | Redis          | `suggest:v2:<sha1(normalised q)>` | 60s                                |
| Product page                                        | Redis          | `pdp:v1:<slug>`                   | 60s                                |
| Filter vocabulary (definitions, options, brands)    | process memory | —                                 | 60s                                |
| Flat category list (breadcrumbs)                    | process memory | —                                 | 60s                                |
| HTTP                                                | CDN / browser  | —                                 | `max-age=30, s-maxage=60, swr=120` |

**Properties of `CatalogCache`:**

- **Normalised keys:** equivalent requests share one entry, e.g. `material:oak,teak` and `material:teak,oak`, or "Teak Bed" and "teak bed".
- **Single-flight:** 50 concurrent misses for the same key run the SQL **once**.
- **Fail-open:** if Redis is down, the request still works, just uncached.
- **No error caching:** 404s and validation errors are never stored.
- **Versioned keys** (`v2`): bumping the version retires old entries when the response shape changes. `v2` was the bump that added `defaultVariantId`.

**Staleness budget:**

- prices and stock on listing and product pages can lag up to 60s, or 5 min for unfiltered listings;
- the filter vocabulary and categories lag up to 60s;
- **the cart always checks live,** so nobody can buy at a stale price or beyond real stock.

---

### 2.14 Scripts

All run through `ts-node -r tsconfig-paths/register`, from `timmbr-core/`.

| Script                           | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                     | When                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `pnpm db:seed:plp`               | Idempotent demo data:<br/>• the vocabulary above;<br/>• 3 brands (Oakline, Hearth & Grain, Timmbr Atelier);<br/>• **150 demo products** (`demo-…` slugs) across beds, sofas, dining, chairs and sideboards, with 1–3 finish variants, mixed stock (12% sold out), 60% discounted, every family image;<br/>• CMS page `catalog` with sections `plp-banner` and `pdp-trust`.<br/>Deterministic: a seeded random generator, so it produces the same data every run. | New dev/staging DB, or to reset demo data                           |
| `pnpm db:seed:plp --purge`       | Removes every `demo-` product (cart items, inventory, images, values, variants, products) in one transaction, then rebuilds the listing                                                                                                                                                                                                                                                                                                                          | Cleaning up                                                         |
| `pnpm db:seed:plp --scale=50000` | Adds N more products in batches of 5000 (`demo-scale-…`) with sync off, then one rebuild                                                                                                                                                                                                                                                                                                                                                                         | Performance testing (purge afterwards)                              |
| `pnpm listing:rebuild`           | `SELECT refresh_product_listing(NULL)`, prints rows and time                                                                                                                                                                                                                                                                                                                                                                                                     | After bulk SQL, a restore with triggers off, or any suspected drift |
| `pnpm listing:verify`            | **Independent** TypeScript recomputation of every listing row, compared field by field (also catches missing, stale and non-INR rows). Exits 1 on any difference.                                                                                                                                                                                                                                                                                                | After migrations or seeds; a health check                           |
| `pnpm listing:scenarios`         | 15+ real writes against the demo data, verifying after each:<br/>• price change, default switch;<br/>• image delete, attribute removal;<br/>• category deactivate and move;<br/>• brand rename and deactivate;<br/>• sell-out; product draft; all variants hidden;<br/>• **a concurrency test**: writer A edits the price and holds its transaction for 1.5s while writer B sells out; both changes must survive.                                                | After changing the triggers or the refresh function                 |
| `pnpm listing:oracle`            | 200 random listing requests (category, filters, brand, price, search with mixed case and 1-letter words, sort, page) compared with a **brute-force** computation: total, page order, every count, price range                                                                                                                                                                                                                                                    | After changing listing SQL, filters or search                       |
| `pnpm listing:explain`           | `EXPLAIN (ANALYZE, BUFFERS)` for 8 listing cases and 4 suggest cases, plus cold and warm API timings                                                                                                                                                                                                                                                                                                                                                             | Performance checks (use `--scale=50000`)                            |

> Run migrations and big seeds on Neon's **direct** host, not `-pooler`. Long transactions and advisory locks misbehave behind the pooler.

---

### 2.15 Tests

Core totals **96 tests** across the catalog and cart specs; the full suite passes (780+).

| Spec                                     | Tests | Covers                                                                                                                        |
| ---------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------- |
| `catalog/listing.mapper.spec.ts`         | 6     | unscoped and scoped counts, zero-count options kept, groups hidden, top-50 cap, price range                                   |
| `catalog/listing.service.spec.ts`        | 12    | normalisation, shared cache keys, cache hit, single-flight, Redis down, category context, TTLs, search normalisation, suggest |
| `listing/listing-filters.spec.ts`        | 7     | parsing, merge, 6 malformed cases, limits, canonical serialize                                                                |
| `listing/listing-query.builder.spec.ts`  | 10    | escaping, binding, skipGroup/skipPrice, in-stock tiebreak, search, word similarity, suggest, one scan + one unnest            |
| `listing/price-range.spec.ts`            | 6     | step choice, scaling, clamping                                                                                                |
| `listing/search-terms.spec.ts`           | 6     | normalisation rules                                                                                                           |
| `product/product-detail.mapper.spec.ts`  | 5     | option groups, pricing and stock, specs and flags, images and brand                                                           |
| `product/product-detail.service.spec.ts` | 4     | caching, 404 rules, inactive category                                                                                         |
| `cart/cart.service.spec.ts`              | +9    | stock and limit rules, guest and user add past stock, merge capping, count                                                    |
| `attribute-definition.service.spec.ts`   | +8    | filter rules, reserved keys, single variant filter, BOOLEAN option, immutability                                              |
| `attribute-value.service.spec.ts`        | +5    | option resolution by label and slug, LIST, BOOLEAN, free text                                                                 |
| `category.service.spec.ts`               | +5    | unique slugs, cycle guard, listing context                                                                                    |
| `throttler.guard.spec.ts`                | +2    | trusted skip, no skip                                                                                                         |

There are no e2e tests; DB-level behaviour is covered by `listing:verify`, `listing:scenarios` and `listing:oracle`.

---

## 3. timmbr-ds

### 3.1 What changed

| Package         | New                                                                                                                                                                   | Changed                                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `@timmbr/utils` | `listing-state` (URL state engine)                                                                                                                                    | —                                                                                                                  |
| `@timmbr/hooks` | `useDebouncedCallback`, `useStoredList`, `useRecentSearches`, `useSearchSuggestions`                                                                                  | —                                                                                                                  |
| `@timmbr/auth`  | cart store (`cart-count.ts`)                                                                                                                                          | `index.ts` exports                                                                                                 |
| `@timmbr/icons` | `SlidersHorizontal`, `ArrowUpDown`, `History`, `Minus`, `ZoomIn`, `ZoomOut`                                                                                           | —                                                                                                                  |
| `@timmbr/ui`    | `FilterPanel`, `FilterDrawer`, `FilterChips`, `Breadcrumb`, `Swatch`, `OptionPicker`, `QuantityStepper`, `StockMeter`, `ProductGallery`, `Snackbar`, `NavSearchPanel` | Chip, Drawer, RangeSlider, Select, NavMenuColumns, NavHeader search, MediaCard, Price, Toast, TimmbrConfigProvider |

Three changesets in `.changeset/` describe the release: `plp-filters.md`, `header-search.md` and `product-page.md`. All are **minor** bumps.

---

### 3.2 @timmbr/utils: listing-state

`packages/utils/src/listing-state.ts` is a framework-free engine for listing URL state. **The query string is the single source of truth**, for example:
`?material=teak,walnut&size=king&price=10000-50000&q=bed&sort=price_asc&page=2`.

```ts
interface ListingState {
  filters: Record<string, string[]>; // key → selected slugs (OR'ed)
  priceMin?: number;
  priceMax?: number;
  q?: string;
  sort?: string;
  page: number; // 1-based
}
interface ListingStateConfig {
  sorts: readonly string[];
  defaultSort: string;
  allowedKeys?: readonly string[]; // only these keys are filter groups
  reserved?: readonly string[]; // extra keys that are never filters (e.g. "category")
  maxGroups?: number /*20*/;
  maxValuesPerGroup?: number /*30*/;
  maxPage?: number /*1000*/;
  maxQueryLength?: number /*100*/;
}
type ListingAction =
  | { type: 'toggle'; key: string; value: string }
  | { type: 'setGroup'; key: string; values: string[] }
  | { type: 'clearGroup'; key: string }
  | { type: 'setPrice'; min?: number; max?: number }
  | { type: 'clearPrice' }
  | { type: 'setSort'; sort: string }
  | { type: 'setQuery'; q?: string }
  | { type: 'setPage'; page: number }
  | { type: 'clearAll' } // filters + price; keeps q and sort
  | { type: 'replace'; state: ListingState };
const LISTING_RESERVED_KEYS = ['q', 'sort', 'page', 'price', 'limit'];
```

| Function                                                             | Rules                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parseListingSearchParams(input, config)`                            | Accepts URLSearchParams, a record or a string. **Never throws**; invalid parts are dropped.<br/>• `q`: trimmed, collapsed, capped.<br/>• `sort`: kept only if allowed and not the default.<br/>• `page`: integer > 1, capped.<br/>• `price=min-max`: either side optional; swapped if inverted.<br/>• Any other slug key is a filter group: values split on `,`, slug-validated, sorted, de-duplicated; limits enforced; repeated keys merge. |
| `serializeListingSearchParams(state, {defaultSort})`                 | **Canonical** query string: keys sorted, values sorted and unique, defaults dropped, `page` only when > 1, commas left readable. The same state always gives the same URL, which is good for caches and SEO.                                                                                                                                                                                                                                  |
| `listingReducer(state, action)`                                      | Pure. **Every action except `setPage` resets to page 1.** `toggle` adds or removes, and an emptied group disappears. `clearAll` keeps the search and sort.                                                                                                                                                                                                                                                                                    |
| `encodeFilters(filters)` / `decodeFilters(str)`                      | `material:teak,walnut;size:king`, core's `filters` parameter format (sorted, validated)                                                                                                                                                                                                                                                                                                                                                       |
| `countActiveFilters(state)`                                          | Selected values, plus 1 for a price range; used for "Filter (3)" badges                                                                                                                                                                                                                                                                                                                                                                       |
| `niceRange(min, max, steps=[500,1000,2000,5000,10000], maxStops=50)` | Smallest step giving ≤ 50 stops; bounds snap outward; always at least one step                                                                                                                                                                                                                                                                                                                                                                |

```ts
const cfg = {
  sorts: ['relevance', 'newest', 'price_asc', 'price_desc', 'discount'],
  defaultSort: 'relevance',
  reserved: ['category'],
};
const state = parseListingSearchParams(searchParams, cfg);
const next = listingReducer(state, { type: 'toggle', key: 'material', value: 'teak-wood' });
router.push(`/products?${serializeListingSearchParams(next, cfg)}`);
```

---

### 3.3 @timmbr/hooks

#### `useDebouncedCallback(callback, delay)`

```ts
interface DebouncedCallback<Args> {
  (...args: Args): void;
  flush(): void;
  cancel(): void;
  isPending(): boolean;
}
```

- Trailing edge only: it runs once calls stop for `delay` ms, with the latest arguments.
- The returned function is stable, and it always calls the newest callback.
- A pending call is cancelled on unmount.

#### `useStoredList<T>({ storageKey, max = 12, getKey, isItem })`

A small list in `localStorage` (recent searches, recently viewed).

```ts
interface StoredList<T> {
  items: T[];
  add(item: T): void;
  remove(key: string): void;
  clear(): void;
}
```

- **Hydration-safe:** built on `useSyncExternalStore` with an empty server snapshot, so the server render and the first client render see `[]`.
- **Live sync:** within the same tab through a `timmbr:stored-list` CustomEvent, and across tabs through the `storage` event.
- **Robust:** `try/catch` around storage (private mode or blocked storage reads as empty); corrupt JSON reads as empty; entries are validated with `isItem`.
- **`add`** moves an existing key to the front and caps the list at `max`.

#### `useRecentSearches({ storageKey, max = 8 })`

- Built on `useStoredList`, with keys compared case-insensitively.
- `add` trims, collapses spaces and caps entries at 100 characters; entries under 2 characters are ignored.
- Also exports `normalizeRecentSearch` and `addRecentSearch` (pure helpers).

#### `useSearchSuggestions(query, fetcher, { minLength = 2, debounceMs = 200, cacheSize = 20 })`

```ts
interface SearchSuggestions<T> {
  items: T[];
  loading: boolean;
  query: string;
}
```

- Normalises the query (trim, collapse, lowercase). Below `minLength` it returns nothing and fetches nothing.
- **Debounced fetch;** each new query **aborts** the previous request (`AbortController`).
- **In-memory LRU cache** of the last 20 answers, so backspacing is instant.
- While loading, it keeps showing the previous answer when the queries are related (typing on or backspacing), so the list doesn't flash empty.
- **Never throws:** a failed request means no suggestions.

---

### 3.4 @timmbr/auth: cart store

`packages/auth/src/cart-count.ts` mirrors the cart for the header badge and "in your cart" states, on every zone.

```ts
interface CartLine { variantId: string; quantity: number }
getCartCount(): number | null              // null until the first load answers
getCartQuantity(variantId): number         // 0 when none/unknown
setCartLines(items: CartLine[])            // replace mirror from core's cart (sums duplicates), broadcast
setCartCount(n)                            // count only (lines kept), broadcast
bumpCartCount(delta)                       // optimistic ±
loadCartCount(): Promise<number | null>    // GET /api/core/cart/count (shared in-flight request)
useCartCount(): number | null              // header badge
useCartQuantity(variantId): number         // "1 in your cart"
```

```mermaid
flowchart LR
  L["useCartCount / useCartQuantity<br/>(once session status is known)"] --> F["GET /api/core/cart/count"]
  F --> S[("module store<br/>{count, lines}")]
  A["add to cart response"] -->|setCartLines| S
  S -->|"BroadcastChannel 'timmbr_cart'"| T[other tabs]
  S --> H[header badge]
  S --> P["PDP: Go to cart / 1 in your cart"]
  X["session changes<br/>(sign-in merges carts)"] -->|reload| F
```

- **Loading:** happens once per page, after the session status is known, and again whenever the signed-in user changes, because signing in merges the guest cart.
- **Cross-tab:** `set*` and `bump*` post the snapshot on BroadcastChannel `timmbr_cart`. A plain `loadCartCount` doesn't broadcast.
- **Failures** keep the last known value.

---

### 3.5 @timmbr/ui: listing components

#### FilterPanel (desktop sidebar)

```ts
type FilterGroupDisplay = 'checkbox' | 'swatch' | 'toggle';
interface FilterOption {
  value: string;
  label: string;
  count?: number;
  selected?: boolean;
  disabled?: boolean /* default: count===0 && !selected */;
  swatch?: string | null;
}
interface FilterGroup {
  key: string;
  label: string;
  display: FilterGroupDisplay;
  options: FilterOption[];
}
interface FilterPriceConfig {
  min;
  max;
  step;
  value?: [number, number];
  format?(v): string;
  onApply(min, max): void;
  onReset(): void;
  resetKey?: string;
}
interface FilterPanelProps {
  groups: FilterGroup[];
  onToggle(key, value): void;
  onClearGroup?(key): void;
  price?: FilterPriceConfig;
  defaultOpen?: string[];
  optionLimit?: number /*5*/;
  searchThreshold?: number /*15*/;
  labels?: Partial<FilterPanelLabels>;
  headerAction?: ReactNode;
  className?: string;
}
```

- **Order:** toggle groups (Switch rows: Fast Delivery, Clearance) at the top, then an accordion with Price followed by each checkbox or swatch group.
- **`FilterOptionList`:**
  - enabled options first, disabled ones last;
  - shows the first `limit` options plus every selected one, with "Show more (n)" / "Show less";
  - adds a search box when a group has more than 15 options;
  - swatch groups show a colour dot.
- **Group header:** the selected count in brand colour, plus a "Clear" link per group.
- **`FilterPriceSlider`:** draft range with Apply and Reset.
  - The draft resets when the applied value, the bounds or `resetKey` change, without an effect.
  - Reset is disabled when everything is already at the bounds.
- **Scrolling:** the body scrolls inside the card when the card has a max height (no overscroll trap).
- **Stateless:** the page owns the state, typically through listing-state.

#### FilterDrawer (mobile)

```ts
interface FilterDrawerProps {
  open;
  onOpenChange(open);
  groups(staged);
  onToggle(key, value);
  price?: Omit<FilterPriceConfig, 'onApply' | 'onReset'>;
  onPriceChange?(min, max);
  onClearAll();
  onApply();
  total: number | null;
  loading?: boolean;
  labels?;
  searchThreshold?;
}
```

- A full-screen bottom `Drawer` (`size="full"`) with two panes:
  - **left:** a vertical tablist of groups with picked-count badges (Quick filters, Price, then each group);
  - **right:** the active group's options.
- **Sticky footer:** "Clear all", plus "Show N results" with a spinner while counting (disabled at 0).
- **Staged:** nothing applies until "Show results"; the page refreshes `total` as the draft changes.

#### FilterChips

`{ chips: {id, label}[]; onRemove(chip); onClearAll?; clearAllLabel?; removeLabel?(label) }`

- One row that scrolls horizontally on phones, wrapping from `sm` up.
- "Clear all" shows only when there is more than one chip.

#### Breadcrumb

`{ items: {label, href?, crossZone?}[]; linkComponent?; ariaLabel?; collapseAfter = 3 }`

- The last item is `aria-current="page"`.
- **`crossZone` items render a plain `<a>`** for a full page load into another zone.
- On phones, the middle items collapse to "…". Server-safe.

#### Swatch

`{ color; size: sm|md|lg; selected?; label? }`

- The colour is passed as the CSS variable `--swatch`, so data-driven colours need no arbitrary classes.
- Light colours (luminance > 0.8) get a border.

---

### 3.6 @timmbr/ui: NavHeader search

**Removed:** the hard-coded mock "popular searches". `popularSearches` still works, but shows only when passed.

**New `NavSearchConfig` fields:**

```ts
recentSearches?: string[]; recentSearchesTitle?; onRecentSearchRemove?(q); onClearRecentSearches?();
clearRecentSearchesLabel?; removeRecentSearchLabel?(q);
results?: { items: NavSearchResult[]; loading?; title?; emptyLabel?; viewAllLabel?(q); minQueryLength? /*2*/ };
onResultSelect?(result);
interface NavSearchResult { id; href; title; subtitle?; price? /* preformatted */; imageUrl?; imageAlt?; crossZone? }
```

**`NavSearchPanel` + `useNavSearchCombobox`:** one shared panel for the desktop popover and the mobile drawer.

```mermaid
stateDiagram-v2
  [*] --> idle: input empty or < 2 chars
  idle --> results: typed ≥ 2 chars and results configured
  results --> idle: cleared
  idle: Recent searches (remove ×, Clear)<br/>+ popular chips if passed
  results: Product rows (image, title, brand, price)<br/>skeleton while loading · "No products match"<br/>"See all results for …" row
```

- **Accessibility:** the input is an ARIA **combobox** (`aria-expanded`, `aria-controls`, `aria-activedescendant`); the panel is a `listbox` of `option`s; focus stays in the input.
- **Keyboard:**
  - ↑ / ↓ move with wrap-around;
  - **Enter** picks the active row, or submits the typed text (empty is ignored);
  - **Delete** removes the active recent search;
  - **Esc** closes.
- **Result rows are real links** (`linkComponent`, or a plain `<a>` when `crossZone`). Enter on an active result clicks the link.
- **The desktop popover** is right-aligned and wider than the input, up to 26rem.

---

### 3.7 @timmbr/ui: product page components

#### ProductGallery

```ts
interface ProductGalleryProps {
  images: { src: string; alt: string }[];
  index?; defaultIndex? /*0*/; onIndexChange?(i);
  renderImage?(image, { priority, sizes, slot: 'main'|'thumbnail'|'lightbox', className }): ReactNode; // e.g. next/image
  aspectRatio? /*'4 / 3'*/; sizes? /*'(min-width:1024px) 50vw, 100vw'*/;
  thumbnails?: 'bottom' | 'left' /*'bottom'*/; hoverZoom? /*true*/; zoomScale? /*2.5*/;
  labels?: { gallery, previous, next, position(i,n), openFullscreen(i,n), thumbnail(i,n), close, zoomIn, zoomOut };
}
```

```mermaid
flowchart TB
  subgraph Desktop["lg and up (thumbnails='left')"]
    TH[vertical thumbnails<br/>scroll inside the image height] --- MAIN[main image 4:3<br/>arrows · hover lens]
    MAIN --> ZP[zoom pane beside it<br/>same shape, zoomScale ×]
  end
  subgraph Mobile["phones"]
    SW[swipe track scroll-snap<br/>counter 2 / 5] --- TR[thumbnail row]
  end
  MAIN -->|click| LB[fullscreen lightbox]
  SW -->|tap| LB
  LB --- G[swipe · pinch 1–3× · double-tap · wheel · arrow keys]
```

- **Main image:** a CSS scroll-snap track, so swipes work natively.
  - The index follows the scroll position once it settles (120 ms).
  - Arrows show from `md` up; the counter shows on phones.
- **Thumbnails:**
  - `bottom`: a row about 4.5 thumbnails wide on phones, 4 on desktop;
  - `left`: from `lg`, a vertical column with the image's height that scrolls;
  - the active one has a 2px **primary border**.
- **Hover zoom** (desktop mouse only; requires `hover:hover`, `pointer:fine` and `lg`):
  - a lens of `100/zoomScale`% follows the pointer;
  - a pane beside the image (`left: calc(100% + 1.5rem)`) **with the frame's exact shape** draws the same cover-cropped image `zoomScale`× larger, shifted to the lens, so what's under the lens is exactly what's shown;
  - the pane uses `image.src` directly, so supply high-resolution images.
- **Lightbox:**
  - a Radix Dialog, fullscreen;
  - **swipe** (50px+, mostly horizontal, unzoomed) to change images;
  - **pinch** up to 3×, double-tap or double-click toggles 2×, wheel zooms, drag pans when zoomed;
  - arrow keys, and `+` / `-`;
  - side arrows only from `md` up.
- **Performance:**
  - the first main image gets `priority` (`eager` and `fetchPriority=high`): it's the LCP;
  - everything else is lazy;
  - the frame keeps its aspect ratio, so there is no layout shift.
- **Accessibility:** `region` with `aria-roledescription="carousel"`; slides are `group` / "slide"; thumbnails have `aria-current`.

#### OptionPicker

```ts
type OptionPickerState = 'available' | 'out-of-stock' | 'unavailable';
interface OptionPickerOption {
  value;
  label;
  swatchHex?;
  imageUrl?;
  state?;
}
interface OptionPickerProps {
  label;
  options;
  value?;
  onChange(value);
  display?: 'swatch' | 'image' | 'pill' /*'pill'*/;
  maxVisible /*8*/?;
  labels?: { outOfStock?; unavailable? };
}
```

- **Legend:** "Finish: Walnut", plus "· Out of stock" in red when the selected option is sold out.
- **Radio group with roving tabindex:** one tab stop; arrow keys move and select, skipping disabled options.
- **Display per option:**
  - `swatch` → 40px colour dot;
  - `image` → 64px photo tile;
  - `pill` → compact chip (h-9), with a colour dot if the option has a hex.
  - Missing data falls back to a pill.
- **Selected:** the brand accent (`border-primary`, plus a `bg-primary/10` tint on pills).
- **Sold-out** options are struck through but **stay selectable**. **Unavailable** ones (combination doesn't exist) are disabled.
- **More than 8 options** render as a `Select` dropdown.

#### QuantityStepper

`{ value; onChange(n); min = 1; max = 99; size: 'md' (44px) | 'lg' (52px); disabled?; labels? }`

- `role="group"`; the − and + buttons disable at the limits.
- Arrow keys step; the value is announced (`<output aria-live>`).

#### StockMeter

`{ available; threshold = 5; label?(n) }`

- Shows "Hurry! Only N left" with a short bar **only when 1 ≤ N ≤ threshold**. Hidden when plentiful or sold out (urgency only while it's true).

---

### 3.8 @timmbr/ui: Snackbar and Toast

#### Snackbar (new)

```ts
snackbar(message, { id?, description?, variant?: 'default'|'success'|'info'|'warning'|'destructive', action?: { label, onClick }, duration?, onDismiss? })
snackbar.success / .info / .warning / .error(message, options?)
snackbar.dismiss(id?)
```

```mermaid
stateDiagram-v2
  [*] --> showing: snackbar()
  showing --> paused: hover / focus / touch
  paused --> showing: leave
  showing --> closing: timeout (4s, 6s with action) / swipe ≥48px / action / ×
  closing --> [*]: 180ms exit, next in queue shows
  showing --> closing: newer snackbar() (newest wins)
```

- **One at a time.** A new one replaces the current one; the others wait. Re-showing the same `id` updates it in place.
- **Look:** an **inverse surface** (dark `grey-950` bar, light text), a variant icon, one inline action in `primary-200`, and a small × button.
- **Placement:**
  - phones: full width with 12px margins;
  - wider screens: a compact centred bar (22–36rem).
  - It sits above the home indicator and `var(--toast-offset-bottom)`.
- **Accessibility:** two live regions that are always present; errors are announced through `role="alert"`.
- **Mounting:** `SnackbarHost` is mounted by `TimmbrConfigProvider`, so every app has it.

#### Toast: automatic snackbar on phones

- `toast(...)`, `toast.success(...)` and the rest **route to the snackbar below 640px** by default. Title, description, variant, duration and `{label, onClick}` actions all carry over.
- **Opt-outs:**
  - per call: `layout: 'toast' | 'snackbar' | 'auto'`;
  - app-wide: `TimmbrConfigProvider config={{ toast: { mobileLayout: 'toast' } }}`.
- `toast.dismiss()` also clears snackbars.
- **Toast viewport fixes:**
  - on phones it spans the screen with 12px margins (it used to overflow the left edge);
  - bottom toasts sit at `calc(1rem + var(--toast-offset-bottom, 0px))`.
- **`--toast-offset-bottom`:** a page with a bar pinned to the bottom (the PDP's mobile buy bar) sets this CSS variable on `<html>` to the bar's height, so toasts and snackbars rise above it.

---

### 3.9 Changes to existing components

| Component                       | Change                                                                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `Chip`                          | `removeLabel` prop. The remove button is keyboard-reachable on non-interactive chips; interactive chips remove on Delete/Backspace. Focus ring. |
| `Drawer`                        | `DrawerContent size="full"` (full screen, no handle) and `showClose`                                                                            |
| `RangeSlider`                   | `thumbLabels` (aria labels), `resetDisabled`; Reset restyled as a clearly clickable underlined text button                                      |
| `Select`                        | `ariaLabel` and `id`; the visible label is linked to the trigger                                                                                |
| `NavMenuColumns`                | promo title uses `text-subtitle-1` (theme token)                                                                                                |
| `MediaCard`                     | the footer uses `mt-auto pt-2`, so **footers line up across a grid row** even when titles or prices wrap                                        |
| `Price`                         | `md` uses a `gap-x-1.5` row gap and no own margin on the discount, so a wrapped "48% Off" starts flush left                                     |
| `NavHeader`                     | search changes ([§3.6](#36-timmbrui-navheader-search))                                                                                          |
| `Toast`, `TimmbrConfigProvider` | snackbar routing and host ([§3.8](#38-timmbrui-snackbar-and-toast))                                                                             |

---

### 3.10 Icons, theme compliance, tests, changesets

- **Icons added** (re-exported from lucide): `SlidersHorizontal`, `ArrowUpDown`, `History`, `Minus`, `ZoomIn`, `ZoomOut`.
- **Theme compliance:** every new component uses tokens only (`grey-*`, `primary`, `primary-200`, `success`, `warning`, `destructive`, `text-body-*`, `text-caption`). Data-driven colours go through CSS variables. `theme-compliance.test.ts` passes.
- **Tests:** UI 369, auth 61, utils (listing-state) and the search hooks.

| Component                                                      | Test file                                               | Story                                      |
| -------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------ |
| listing-state                                                  | `utils/src/listing-state.test.ts`                       | —                                          |
| search hooks                                                   | `ui/src/search-hooks.test.tsx`                          | —                                          |
| cart store                                                     | `auth/src/cart-count.test.ts`                           | —                                          |
| FilterPanel / FilterDrawer / FilterChips / Breadcrumb / Swatch | `*.test.tsx` each                                       | Navigation/*, Display/Swatch               |
| NavSearch                                                      | `NavHeader/NavSearch.test.tsx` (+ `NavHeader.test.tsx`) | NavHeader → SearchWithRecentAndSuggestions |
| ProductGallery                                                 | `ProductGallery.test.tsx` (including lightbox swipe)    | Display/ProductGallery                     |
| OptionPicker / QuantityStepper / StockMeter                    | `*.test.tsx` each                                       | Forms/*, Display/StockMeter                |
| Snackbar + toast routing                                       | `Snackbar/Snackbar.test.tsx`                            | Feedback/Snackbar                          |

---

## 4. timmbr-storefront

### 4.1 What changed, by zone

| Zone        | Files                                                                                                                                        | What                                                                     |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **catalog** | `src/app/products/page.tsx`, `category/[slug]/page.tsx`                                                                                      | listing pages through the shared `ListingPage`                           |
|             | `src/app/products/[slug]/page.tsx`, `strings.ts`                                                                                             | the product page (was a placeholder)                                     |
|             | `src/app/products/api/listing-facets/route.ts`                                                                                               | counts for the mobile drawer                                             |
|             | `src/app/products/api/search-suggest/route.ts`                                                                                               | header typeahead proxy (used by every zone)                              |
|             | `src/components/Listing/*`                                                                                                                   | listing UI                                                               |
|             | `src/components/Product/*`                                                                                                                   | product page UI                                                          |
|             | `src/components/ProductCard/*`                                                                                                               | card and `WishlistProductCard`                                           |
|             | `src/components/Header/*`, `Footer/*`                                                                                                        | live search, cart count, footer                                          |
|             | `src/lib/api/*`                                                                                                                              | `client` (internal key), `listing`, `product`, `cms`, `browser`, `types` |
|             | `src/lib/{listing,product,wishlist,zones}.ts`                                                                                                | URL mapping, variant logic, wishlist store, zone links                   |
|             | `src/env.ts`, `.env.example`                                                                                                                 | `CORE_INTERNAL_KEY`                                                      |
|             | removed                                                                                                                                      | root `loading.tsx` and the old placeholder strings                       |
| **shell**   | `src/components/Header/*`                                                                                                                    | live search, cart count                                                  |
|             | `src/lib/auth/server/session/guest-cart.ts` (new), `handlers/{core-passthrough,shared,sign-in,security,oauth}.ts`, `core.ts`, `constants.ts` | guest cart cookie and merge on sign-in                                   |
| **account** | `src/components/Header/*`, `ProductCard.tsx`, `strings.ts`                                                                                   | live search, cart count, the bare heart                                  |
| **all**     | `package.json`, `pnpm-workspace.yaml`                                                                                                        | `@timmbr/*` linked through yalc for local DS development                 |

---

### 4.2 Routing and multi-zone rules

```mermaid
flowchart LR
  B[Browser] --> SH["shell :3000"]
  SH -->|"/products*  /category*  /catalog-static*"| CA["catalog zone :3001<br/>(no basePath, assetPrefix /catalog-static)"]
  SH -->|"/account*"| AC[account zone]
  SH -->|"/checkout*"| CO[checkout zone]
  SH -->|"/api/auth/*  /api/core/*"| BFF["shell BFF route handlers"]
```

| Route (catalog zone)           | What                                                     |
| ------------------------------ | -------------------------------------------------------- |
| `/products`                    | all products, or search results with `?q=`               |
| `/category/[slug]`             | a category listing (with subcategories)                  |
| `/products/[slug]`             | product detail page                                      |
| `/products/api/listing-facets` | GET, facet counts for the mobile drawer (edge cache 30s) |
| `/products/api/search-suggest` | GET, typeahead proxy (edge cache 60s)                    |

**Multi-zone rules learned along the way:**

- **Links into another zone must be a plain `<a>`**, a full page load, not `next/link`. Hence `crossZone` on breadcrumbs, the footer, search results and the cart button.
- The catalog zone has **no basePath** (it owns several top-level paths) but **`assetPrefix: /catalog-static`**, and its own image path `/catalog-static/_next/image`.
- **The API routes live under `/products/api/*`**, not `/catalog-static/*`. A route folder named like the asset prefix breaks `next/font` in Turbopack.
- **No `loading.tsx` in the catalog zone:**
  - a loading boundary makes Next stream a `200` before the page knows it's a 404;
  - without one, unknown categories, pages past the end and unknown products return **real 404s**;
  - listing changes dim in place instead of showing a skeleton.

---

### 4.3 Data layer and caching

| File                          | Function                                           | Endpoint                                   | Cache                                                                                |
| ----------------------------- | -------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| `lib/api/client.ts`           | `api`                                              | core `/api/v1`, sends **`x-internal-key`** | —                                                                                    |
| `lib/api/listing.ts`          | `getListing(query)`                                | `/catalog/listing`                         | `no-store` (core's Redis is the cache) + React `cache()` to dedupe metadata and page |
|                               | `getListingFacets(query)`                          | `/catalog/listing/facets`                  | `no-store`                                                                           |
|                               | `getSearchSuggestions(q)`                          | `/catalog/search/suggest`                  | `no-store`                                                                           |
| `lib/api/product.ts`          | `getProduct(slug)`                                 | `/catalog/products/:slug`                  | `no-store` + React `cache()`                                                         |
| `lib/api/cms.ts`              | `getPlpBanner()`, `getPdpTrust()`                  | `/pages/catalog`                           | **`revalidate: 300`, tags `page`, `page-catalog`**                                   |
| `lib/api/browser.ts` (client) | `cartApi.add`, `wishlistApi.list/check/add/remove` | **`/api/core/*`** (shell BFF, same origin) | `no-store`                                                                           |

**Why `no-store` for catalog data:** core already caches each normalised request in Redis. A second per-URL Next data cache with its own expiry would only stack staleness. React `cache()` still dedupes the call between `generateMetadata` and the page in one request.

**Why the CMS is different:** CMS content changes rarely and isn't per-request, so it uses Next's data cache (5 minutes, tag-revalidatable). A failed CMS call falls back to built-in copy.

**The two zone API routes:**

| Route                          | Validates                                                                                        | Cache-Control on success                                     | On failure     |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | -------------- |
| `/products/api/listing-facets` | `category` slug (400 otherwise); parses the URL the same way as the page                         | `public, max-age=0, s-maxage=30, stale-while-revalidate=60`  | 502 `no-store` |
| `/products/api/search-suggest` | `q` trimmed and capped at 100; under 2 chars returns `[]` without calling core (`s-maxage=3600`) | `public, max-age=0, s-maxage=60, stale-while-revalidate=120` | 502 `no-store` |

---

### 4.4 Listing pages

#### Component map

```mermaid
flowchart TD
  P["products/page.tsx · category/[slug]/page.tsx"] --> LP["ListingPage (server)<br/>getListing once · notFound rules · metadata"]
  LP --> PR["ListingProvider (client)<br/>draft state · debounce · navigation"]
  PR --> BN["ListingBanner (Suspense, CMS)"]
  PR --> LH["ListingHeader<br/>breadcrumb · H1 · count · sort · subcategory chips"]
  PR --> MB["MobileListingBar<br/>Sort + Filter (opens MobileFilterDrawer)"]
  PR --> FS["FilterSidebar (desktop, sticky, scrolls)"]
  PR --> LR["ListingResults (dims while pending)"]
  LR --> AF["ActiveFilters (chips incl. search)"]
  LR --> PG["ProductGrid → WishlistProductCard"]
  LR --> EL["EmptyListing (search / filters / empty category)"]
  LR --> PA["ListingPagination"]
```

#### URL ↔ core mapping (`src/lib/listing.ts`)

- **`LISTING_CONFIG`** = `{ sorts, defaultSort: 'relevance', reserved: ['category'] }`.
- **`parseListingUrl(params)`:** listing-state parsing of the page URL. Unknown parameters such as `utm_*` are ignored here and never forwarded.
- **`toListingQuery(state, category)`:** builds core's parameters. All filters travel as **one** `filters=key:v1,v2;…` parameter.
- **`stateFromListing(listing)`:** builds the state from what **core applied**, so the page renders what core actually used.
- **`listingHref(basePath, state)`:** the canonical URL.
- **`isNarrowed(state)`:** filters, price or search are present (such pages are `noindex`).
- **`toFilterGroups(facets, state)`:** facets mapped to `FilterPanel` groups. The selection comes from the possibly-draft state.
- **`activeChips(state, facets)`:** the search chip **first** (`“q”`), then one chip per value (toggles use the group name), then the price chip.

#### Desktop filtering: optimistic and debounced

```mermaid
sequenceDiagram
  participant U as Shopper
  participant FP as FilterPanel
  participant LP as ListingProvider
  participant R as Next router
  participant S as Server (ListingPage → core)
  U->>FP: tick "Teak"
  FP->>LP: dispatch(toggle, {debounce:true})
  LP->>LP: draft = reducer(draft) → checkbox ticks at once
  U->>FP: tick "Walnut" (within 250ms)
  LP->>LP: draft updated, timer restarted
  Note over LP: 250ms after the last tick
  LP->>R: startTransition(router.push(url, {scroll:false}))
  LP-->>U: results dim (data-pending, opacity 60%)
  R->>S: RSC request for the new URL
  S-->>R: new listing
  R-->>LP: new `applied` → generation bump → draft follows URL
```

- **Generation counter:** a new URL, including back/forward to an earlier one, bumps a generation during render, so any stale draft is discarded with no effect. This fixed back navigation keeping old ticks.
- **Sort and pagination navigate immediately** (no debounce). Every change except paging resets to page 1.
- **The sidebar** is `sticky top-[5.5rem] max-h-[calc(100dvh-6.5rem)]` and scrolls on its own, so the wheel over the filters moves the filters, not the page.
- **The price slider** applies on "Apply"; picking the full range clears the price filter. `resetKey` drops an un-applied drag when the URL changes.
- **Sidebar "Clear all"** clears filters and price but keeps the search. **Chips "Clear all"** clears the search too.

#### Mobile filtering: staged

```mermaid
stateDiagram-v2
  [*] --> closed
  closed --> editing: tap Filter (fresh drawer, draft = URL state)
  editing --> counting: toggle / price change
  counting --> editing: counts arrive (debounced 250ms, previous request aborted)
  editing --> applying: "Show N results"
  applying --> closed: one router.push with the whole draft
  editing --> closed: close / back (URL never changed)
```

- **The draft lives in the drawer.** Each change fetches `/products/api/listing-facets?<draft>` to refresh the counts and the "Show N results" total.
- **The bottom bar** (`MobileListingBar`) uses the **same 2-column grid and gaps as the product grid**, so the Sort and Filter tiles line up with the cards. The filter count is a primary-coloured badge. It isn't sticky, because the header already sticks.

#### Other listing components

- **ListingPage:**
  - **`nothingToFilter`** (an empty category, or a search with no results and no filters) hides the sidebar, the mobile bar, sort and chips, and gives the empty state the full width.
  - **404** for an unknown category, or a page past the end when there are results.
- **EmptyListing** has three shapes:
  1. **search with no results:** tips, removable filter chips, "Clear all filters", and "Clear search" / "Browse all products";
  2. **filters matched nothing:** removable chips and "Clear all filters";
  3. **empty category:** "Explore {parent}" and "Browse all products".
- **ListingPagination:** numbered with ellipses (first, last and ±1 around the current page). The links are real `<Link>`s that keep filters and sort, with "Showing a–b of N".
- **ProductGrid:** 2 columns on phones, 3 on desktop. **The first 3 cards load eagerly** (LCP); `sizes` matches the layout.
- **ListingBanner:** the CMS `plp-banner` section in its own Suspense (fallback copy and image), with a skeleton of the same size.
- **ListingHeader:** breadcrumb (Home is crossZone), H1, live count, desktop sort, subcategory chips.

---

### 4.5 Header search

`useHeaderSearch()` in every zone's `components/Header/` returns the `NavSearchConfig`:

|                 | catalog                                                                                                                                 | shell / account                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Recent searches | `useRecentSearches({ storageKey: 'timmbr:recent-searches:v1' })`. **Shared by all zones**, because they're one origin behind the shell. | same                                                             |
| Suggestions     | `useSearchSuggestions(value, fetch('/products/api/search-suggest?q='))`                                                                 | same (the route is served by the catalog zone through the shell) |
| Result rows     | `/products/<slug>` with `next/link`                                                                                                     | the same links with `crossZone: true` (full load)                |
| Submit          | add to recent, then **`router.push('/products?q=…')`**                                                                                  | add to recent, then **`window.location.assign(...)`**            |
| Prices          | `formatCurrency(price, currency)`                                                                                                       | same                                                             |

```mermaid
sequenceDiagram
  participant U as Shopper
  participant H as Header (NavSearch)
  participant LS as localStorage
  participant Z as /products/api/search-suggest (catalog zone)
  participant C as core /catalog/search/suggest
  U->>H: focus (empty)
  H->>LS: read recent searches
  H-->>U: Recent searches list
  U->>H: types "teak"
  Note over H: 200ms debounce, previous request aborted
  H->>Z: GET ?q=teak
  Z->>C: GET (x-internal-key) — Redis 60s
  C-->>Z: top 5
  Z-->>H: { products } (edge cache 60s)
  H-->>U: product rows + "See all results"
  U->>H: Enter
  H->>LS: add "teak" to recent
  H->>U: navigate /products?q=teak
```

On the results page, the search shows as the first chip; removing it keeps the filters.

---

### 4.6 Product detail page

#### Page (`src/app/products/[slug]/page.tsx`, server)

1. `Promise.all([getProduct(slug), searchParams, getPdpTrust()])`. Unknown → **`notFound()`**, a real 404.
2. **`resolveVariant(product, query)`** picks the variant from the URL (`?finish=walnut`), so the first paint already shows the right image, price and SKU.
3. Renders:
   - the breadcrumb;
   - `<ProductView>`;
   - `<Suspense><SimilarProducts/></Suspense>`;
   - `<RecentlyViewed>`;
   - the JSON-LD.
4. **`generateMetadata`:** title `"<product> | timmbr"`, the description, **canonical `/products/<slug>`** (variant parameters fold into one URL), and OpenGraph with the first image.

#### Variant logic (`src/lib/product.ts`)

| Function                                | Rule                                                                                                                                                                                                                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `selectionFromParams`                   | only valid group keys and values from the URL                                                                                                                                                                                                                                                    |
| `bestVariant(selection, candidates)`    | score = 2 × matching options + 1 if in stock; the highest wins; ties go to core's order (default first)                                                                                                                                                                                          |
| `resolveVariant`                        | the default variant without a selection, else `bestVariant`                                                                                                                                                                                                                                      |
| **`selectOption(current, key, value)`** | the variants having that value, and among them the one that **keeps as many current choices as possible**. Picking an option that doesn't exist with the current choices switches the other options, so **every variant stays reachable**. Example: the Koto chair's olive only comes in velvet. |
| `optionStates`                          | per option: `available` or `out-of-stock`, based on where picking it would land. Never disabled.                                                                                                                                                                                                 |
| **`variantImages(variantId)`**          | the variant's own photos first, then the shared ones (other variants' photos left out). **A variant with no photos of its own shows every image.**                                                                                                                                               |
| `optionImages(key)`                     | a photo per option (the first image of a variant with that option), or null if any option lacks one                                                                                                                                                                                              |
| `variantHref`                           | the default variant gets the clean URL; others get `?<group>=<value>…`                                                                                                                                                                                                                           |
| `productJsonLd`                         | ProductGroup + `hasVariant` offers, plus BreadcrumbList ([§4.9](#49-seo))                                                                                                                                                                                                                        |

#### ProductView (client): layout and state

```mermaid
flowchart LR
  subgraph lg["Desktop grid 6fr | 5fr, gap 3rem"]
    G["ProductGallery<br/>thumbnails left · zoom 2× · 4:3<br/>sticky top-[5.5rem] z-20"]
    BB["BuyBox"]
  end
  MBB["MobileBuyBar (phones, fixed bottom)"]
  G --- BB
  BB -.->|"actions row observed"| MBB
```

**State:**

- `variantId` starts from the server's choice.
- `quantity` is bounded at `min(quantity, available)`.
- **Changing an option:** `selectOption`, then `history.replaceState(null, '', variantHref)`. The URL is **replaced, not pushed**, so there's no history spam. Price, SKU, stock and images switch instantly with no server round trip.
- **The gallery is keyed by the image set,** so switching to a variant with different photos restarts at its first photo.
- **`z-20` on the sticky gallery** keeps the hover-zoom pane above the buy column.
- **The variant is recorded as recently viewed** on mount.

#### BuyBox sections (in order)

1. Clearance badge, then the title (H1), then "by {brand → `/products?brand=…`} · Product ID: {SKU}".
2. Price (with compare-at and "N% Off"), then "MRP incl. of all taxes".
3. **One `OptionPicker` per group:**
   - **swatches** when the group is SWATCH;
   - **photo tiles** for the **first** non-swatch group where every option has its own photo (only one group, so photos never repeat);
   - otherwise **pills**.
4. Stock: **StockMeter** ("Please hurry! Only N left", shown at 5 or fewer), or a sold-out hint.
5. **The actions row:**

```mermaid
flowchart TD
  A{"this variant in cart?<br/>useCartQuantity > 0<br/>and not 'adding more'"} -- no --> B["QuantityStepper (max = available − inCart)<br/>+ ADD TO CART (52px)<br/>+ wishlist heart"]
  A -- yes --> C["GO TO CART (link to /checkout, crossZone)<br/>+ wishlist heart"]
  C --> D["✓ 2 in your cart · Add more"]
  D -->|"Add more"| B
  B -->|"added"| C
```

6. Inline error (`role="alert"`) for a stock refusal.
7. Delivery line: "Fast delivery: ships within **24–48 hours**" with the fast-delivery flag, otherwise "Ships within **5–7 days**".
8. **TrustBadges:** the CMS `pdp-trust` section (fallback: Free shipping*, 60 months warranty*, Free installation*, No-cost EMI, plus a note).
9. Accordion: **Description** (open), **Specifications** (DataList), **Care & warranty**.

#### MobileBuyBar

- An `IntersectionObserver` watches the buy-buttons row. While that row is off-screen, a bar slides up at the bottom with the price and **Add to cart / Go to cart**. Phones only (`lg:hidden`).
- While visible, it sets **`--toast-offset-bottom`** on `<html>` to its height, so snackbars sit above it.

#### SimilarProducts and RecentlyViewed

- **SimilarProducts** (server, Suspense):
  - `getListing({ category })` reuses core's cached listing;
  - leaves out the current product, takes 8, and renders a `ProductRail`;
  - a skeleton of the same size prevents layout jump;
  - any failure renders nothing.
- **RecentlyViewed** (client):
  - `useStoredList({ storageKey: 'timmbr:recently-viewed:v1', max: 12 })`;
  - snapshot `{ productId, variantId, slug, title, price, compareAtPrice, currency, image, imageAlt }`;
  - leaves out the current product; hidden when empty (the server render is always empty).
- **ProductRail:** a horizontal snap scroller, about 2.4 cards visible on phones and 4 on desktop.

---

### 4.7 Cart, wishlist, snackbars

#### Add to cart (`useAddToCart`)

```mermaid
sequenceDiagram
  participant U as Shopper
  participant BB as BuyBox
  participant CS as cart store (@timmbr/auth)
  participant BFF as shell /api/core (BFF)
  participant C as core /cart/items
  U->>BB: ADD TO CART (qty 2)
  BB->>BB: ignore if a request is in flight (no double add)
  BB->>CS: bumpCartCount(+2) — header updates at once
  BB->>BFF: POST /api/core/cart/items {variantId, 2}
  BFF->>C: + Bearer (if signed in) + guest cookie (if any)
  alt success
    C-->>BFF: cart (+ Set-Cookie timmbr_guest_cart on first add)
    BFF-->>BB: cart (cookie re-issued on storefront domain)
    BB->>CS: setCartLines(cart.items) — exact count + per-variant
    BB-->>U: button → GO TO CART · "✓ 2 in your cart" · snackbar "Added to cart · VIEW CART"
  else 409 CART_ITEM_OUT_OF_STOCK / CART_QUANTITY_LIMIT / 422 VARIANT_UNAVAILABLE
    C-->>BB: error {details}
    BB->>CS: bumpCartCount(−2) — rollback
    BB-->>U: inline message ("Only 1 left. Lower the quantity to add it.")
  end
```

#### Wishlist (`src/lib/wishlist.ts`)

- **One store per page, one request:**
  - `GET /api/core/wishlist` loads once when the shopper is signed in, however many hearts are on the page;
  - signing out clears it.
- **Card hearts** (`WishlistProductCard`):
  - filled when **any** variant of the product is saved;
  - tapping saves the card's `defaultVariantId`, or removes the saved variant;
  - **the heart style:** a bare white outline heart on the photo with a soft shadow, filled terracotta when saved; it doesn't trigger the card link.
- **PDP heart:** saves **exactly the selected variant**.
- **Signed out:** the heart opens the sign-in modal and saves after sign-in (unless it's already saved).
- **Optimistic:** the change shows at once, rolls back on error, and confirms with a snackbar on phones (toast on desktop).

#### Snackbars in practice

Every existing `toast.*` call (add to cart, wishlist, account Move to cart and Remove) shows as a **snackbar on phones** automatically and as a toast on desktop. No zone code changed for this.

---

### 4.8 Shell BFF: guest cart cookie and merge

**The problem:**

- core keeps guest carts in Redis, identified by an httpOnly cookie `timmbr_guest_cart` that **core** sets;
- browsers only talk to the storefront domain;
- the shell's `/api/core/*` proxy dropped all cookies in both directions;
- so guest carts couldn't work, and nothing merged the guest cart at sign-in.

**The fix** (`zones/shell/src/lib/auth/server/session/guest-cart.ts`):

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as shell /api/core proxy
  participant C as core
  B->>P: POST /api/core/cart/items (cookies: session + timmbr_guest_cart + others)
  P->>C: forwards ONLY "Cookie: timmbr_guest_cart=…" (+ Bearer from session)
  C-->>P: 200 + Set-Cookie: timmbr_guest_cart=<id>; Max-Age=604800; Domain=api…
  P-->>B: re-issued on the storefront domain: HttpOnly, SameSite=Lax, Path=/, Secure in prod, same Max-Age, no Domain
  Note over P: every other upstream Set-Cookie is still dropped
```

| Function                                             | Does                                                                                                                                                                                                              |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `guestCartCookieHeader(jar)`                         | `"timmbr_guest_cart=<value>"`, or undefined                                                                                                                                                                       |
| `parseGuestCartSetCookie(setCookies)`                | finds core's cookie: value and Max-Age (or Expires)                                                                                                                                                               |
| `relayGuestCartCookie(upstream, jar)`                | re-issues it, or clears it when core clears it                                                                                                                                                                    |
| `mergeGuestCart(request, accessToken, response, ip)` | after sign-in: `POST core /cart/merge` with the new Bearer and the guest cookie, then clears the cookie. **Best effort:** a failure never fails the sign-in, and the cookie is kept so a later attempt can merge. |

**Where the merge runs:**

- `signedIn(session, request)` (now async), used by OTP verify, password login, password set and password change;
- the OAuth callback.

**Security:**

- session cookies never reach core, and core's other cookies never reach the browser;
- non-GET calls still require the same origin (CSRF check);
- `/api/core/auth/*` stays blocked.

---

### 4.9 SEO

| Page               | Title                                                        | Canonical                                | Robots                                                      | JSON-LD                                                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/products`        | "All products \| timmbr" or "Results for “q” \| timmbr"      | clean path (+ `?page=n` beyond page 1)   | `noindex, follow` when filtered, priced, searched or sorted | —                                                                                                                                                                                                                                              |
| `/category/[slug]` | "{Category} \| timmbr" (description from core, or generated) | `/category/<slug>` (+ page)              | same rule                                                   | `BreadcrumbList`                                                                                                                                                                                                                               |
| `/products/[slug]` | "{Product} \| timmbr"                                        | **`/products/<slug>`** for every variant | indexed                                                     | `ProductGroup` (variesBy, `hasVariant` → Product with sku, name "Title (Walnut / King)", variant images, Offer with price, INR, availability `InStock` / `LimitedAvailability` / `OutOfStock`, `NewCondition`, variant URL) + `BreadcrumbList` |

Facet pages are `noindex, follow` so search engines don't index thousands of filter combinations, but still follow links to products.

---

### 4.10 Tests

| Zone    | Tests                                                            | Files                                                                                                                                                                                                                                        |
| ------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| catalog | **69**                                                           | category, product and products page tests; listing-facets route; Footer; Header; `useHeaderSearch`; EmptyListing; ListingPagination; ListingProvider; **ProductView** (8); **WishlistProductCard** (4); `lib/listing`; **`lib/product`** (9) |
| shell   | 63 total, including **guest-cart** (7) and `useHeaderSearch` (2) |                                                                                                                                                                                                                                              |
| account | 92                                                               | existing, updated for the heart                                                                                                                                                                                                              |

---

## 5. End-to-end flows

### 5.1 A listing page load

```mermaid
sequenceDiagram
  participant B as Browser
  participant SH as shell
  participant CA as catalog zone (RSC)
  participant CMS as core /pages/catalog
  participant L as core /catalog/listing
  participant R as Redis
  participant PG as Postgres (ProductListing)
  B->>SH: GET /category/beds?material=teak-wood&sort=price_asc
  SH->>CA: rewrite
  CA->>CA: parseListingUrl → toListingQuery (filters=material:teak-wood)
  CA->>L: GET … (x-internal-key, no-store)
  L->>L: validate, normalise, key=listing:v2:sha1
  L->>R: GET key
  alt hit
    R-->>L: cached JSON
  else miss (single-flight)
    L->>PG: page query ‖ aggregate query (parallel)
    PG-->>L: rows + counts
    L->>R: SETEX 60s
  end
  L-->>CA: listing (applied, facets, products)
  CA->>CMS: banner (Next cache 5 min, streamed in Suspense)
  CA-->>B: HTML (or 404 if unknown category / page past end)
```

### 5.2 A product page load and variant switch

```mermaid
sequenceDiagram
  participant B as Browser
  participant CA as catalog zone
  participant P as core /catalog/products/:slug
  participant R as Redis
  B->>CA: GET /products/koto-boucle-curved-accent-chair?color-finish=charcoal-grey
  CA->>P: getProduct (React cache shares with metadata)
  P->>R: pdp:v1:<slug> (60s)
  R-->>P: hit / or DB query + store
  P-->>CA: product (all variants, images, groups)
  CA->>CA: resolveVariant → charcoal variant
  CA-->>B: HTML with charcoal photo, price, SKU (streamed Similar products after)
  B->>B: pick "Olive Forest" → selectOption → olive+velvet variant
  B->>B: history.replaceState(?color-finish=olive-forest&upholstery=brushed-velvet)
  Note over B: no network: all variants were in the page
```

### 5.3 Data freshness after an admin edit

```mermaid
sequenceDiagram
  participant A as Admin
  participant PG as Postgres
  participant PL as ProductListing
  participant R as Redis
  participant S as Shopper
  A->>PG: change price ₹24,999 → ₹22,999
  PG->>PL: trigger refreshes the row (same transaction)
  Note over R: cached listing / PDP still says ₹24,999
  S->>R: within 60s → sees ₹24,999 (cached)
  S->>PG: add to cart → cart re-prices from Product → ₹22,999 (always correct)
  Note over R: after TTL (60s, or 300s unfiltered) → new price everywhere
```

---

## 6. Caching: every layer in one place

```mermaid
flowchart TB
  subgraph Browser
    LS["localStorage<br/>recent searches · recently viewed"]
    MEM["in-memory<br/>suggest LRU (20) · cart store · wishlist store"]
  end
  subgraph Edge["CDN / Vercel edge"]
    E1["/products/api/search-suggest s-maxage 60 (+3600 for empty)"]
    E2["/products/api/listing-facets s-maxage 30"]
  end
  subgraph Next["catalog zone"]
    RC["React cache() per request<br/>getListing / getProduct dedupe"]
    DC["Next data cache<br/>CMS 300s (tags page, page-catalog) · categories"]
  end
  subgraph Core
    RD["Redis<br/>listing/facets 60s|300s · suggest 60s · pdp 60s"]
    PM["process memory<br/>facet vocabulary 60s · categories 60s · single-flight"]
    HT["HTTP Cache-Control<br/>max-age 30 · s-maxage 60 · swr 120"]
  end
  DB[("ProductListing<br/>always current (triggers)")]
  Browser --> Edge --> Next --> Core --> DB
```

| Layer                     | What                                      | Lifetime                         | Invalidation                                  |
| ------------------------- | ----------------------------------------- | -------------------------------- | --------------------------------------------- |
| Postgres `ProductListing` | listing rows                              | always current                   | triggers, same transaction                    |
| core process memory       | facet vocabulary, flat categories         | 60s                              | expiry; categories re-read before a 404       |
| core Redis                | listing, facets, suggest, PDP             | 60s (300s unfiltered listings)   | expiry; version prefix for shape changes      |
| core HTTP headers         | catalog endpoints                         | max-age 30, s-maxage 60, swr 120 | expiry                                        |
| storefront zone routes    | suggest, facets                           | edge 60s / 30s                   | expiry                                        |
| Next data cache           | CMS sections, category tree               | 300s                             | `revalidateTag('page-catalog')`               |
| React `cache()`           | one request's fetches                     | one render                       | —                                             |
| browser memory            | suggestions LRU, cart and wishlist stores | the page's lifetime              | server answers; BroadcastChannel for the cart |
| localStorage              | recent searches (8), recently viewed (12) | until cleared                    | user actions                                  |
| **never cached**          | cart, wishlist writes, 404s, errors       | —                                | —                                             |

---

## 7. Compromises, limits and things to know

| Topic                              | Detail                                                                              | Why it's acceptable / what to do                                                                       |
| ---------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Staleness                          | pages may lag up to 60s (5 min for unfiltered listings) after price and stock edits | the cart checks live; standard for shops                                                               |
| Write cost                         | triggers refresh listing rows on catalog writes                                     | milliseconds per product; sales skip it unless stock crosses zero                                      |
| Search                             | no typo tolerance, synonyms or popularity; title + brand only                       | the MVP choice; an external engine can be fed from `ProductListing` later                              |
| One variant-level filter           | only Finish filters at variant level                                                | a per-variant read model is the upgrade path                                                           |
| INR only                           | non-INR products aren't listed                                                      | the current market                                                                                     |
| Unfiltered all-products counts     | about 200ms in the DB at 50k products                                               | cached 5 min                                                                                           |
| Unknown query parameters           | core's ValidationPipe 400s on unknown parameters (`forbidNonWhitelisted`)           | the zone parses the URL and forwards only known parameters; never call core listing with raw page URLs |
| Variant images                     | only images with `variantId` switch per variant                                     | the admin must tag variant photos (the seed tags 7)                                                    |
| Hover zoom                         | the pane uses the original image URL                                                | upload high-resolution images (≥1200px)                                                                |
| Mobile toast actions               | only `{label, onClick}` actions carry into snackbars; a JSX action is dropped       | use config actions                                                                                     |
| FilterDrawer ids                   | fixed DOM ids: mount only one drawer at a time                                      | true today                                                                                             |
| Guest cart                         | expires with core's `GUEST_CART_TTL_DAYS` (7); merge is best effort                 | the cookie is kept on failure                                                                          |
| Recently viewed / recent searches  | per device only (localStorage)                                                      | no personal data on the server; MVP                                                                    |
| Adding to the cart doesn't reserve | stock can sell out between add and checkout                                         | orders reserve; the cart revalidates                                                                   |
| Migrations                         | run on Neon's direct host                                                           | the pooler breaks long transactions and advisory locks                                                 |

---

## 8. Release and deployment checklist

**timmbr-core**

- [ ] Commit the staged changes (7 migrations, catalog module, cart, attributes, scripts).
- [ ] On staging and production, run `prisma migrate deploy` on the **direct** (non-pooler) Neon URL. The read model is backfilled by the migrations.
- [ ] Optional demo data on staging: `pnpm db:seed:plp`. Run `seed-categories.ts` first if the categories are missing.
- [ ] Health check: `pnpm listing:verify` should print "✓ ProductListing matches the catalog".
- [ ] Set `CORE_INTERNAL_KEY` (≥32 chars) in core's environment.

**timmbr-ds**

- [ ] Commit (including `.changeset/plp-filters.md`, `header-search.md`, `product-page.md`).
- [ ] Run `pnpm changeset version`, then publish (minor bumps: ui, utils, hooks, icons, auth).

**timmbr-storefront**

- [ ] Bump `@timmbr/*` to the published versions, run `pnpm ds:unlink`, and remove the yalc `overrides` from `pnpm-workspace.yaml`.
- [ ] Set **`CORE_INTERNAL_KEY`** (the same value as core) on the **catalog** Vercel project. Locally it goes in `zones/catalog/.env.local`.
- [ ] Deploy shell (BFF guest cart), catalog and account.
- [ ] Smoke test:
  - listing filters and sort;
  - the mobile drawer counts;
  - search suggestions from the home page;
  - PDP variant switch;
  - guest add to cart (the badge updates on every zone);
  - sign in (the guest cart merges);
  - wishlist hearts;
  - an unknown slug returns a 404 status.

**Local development reminders**

- After DS changes: rebuild the package, run `pnpm ds:link`, then **stop the zone, delete its `.next`, and start it**. Turbopack's persistent cache otherwise serves old CSS and JS.
- Core local: `NEXT_PUBLIC_API_URL=http://localhost:8000` for the shell, `CORE_API_URL` for the catalog.
