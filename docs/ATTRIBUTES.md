# Attributes System

Attributes give products and variants structured, typed metadata — things like Material, Colour, or Dimensions. Some attributes also power the storefront filter panel, turning discrete options into clickable facets that shoppers use to narrow a listing.

---

## Table of Contents

1. [Data Model](#data-model)
2. [Attribute Types](#attribute-types)
3. [Attribute Scopes](#attribute-scopes)
4. [The Filterable System](#the-filterable-system)
5. [Options](#options)
6. [Admin Console Flow](#admin-console-flow)
7. [Storefront Filter Flow](#storefront-filter-flow)
8. [Backend (timmbr-core) Architecture](#backend-architecture)
9. [Rules and Constraints](#rules-and-constraints)

---

## Data Model

```
AttributeDefinition
├── id           UUID
├── name         "Material"
├── key          "material"           ← URL slug, set-once, globally unique
├── type         STRING | INTEGER | DECIMAL | LIST | BOOLEAN
├── scope        PRODUCT | VARIANT
├── unit         "cm" | "kg" | null   ← appended to numeric values
├── isFilterable boolean              ← surfaces in storefront filter panel
├── displayType  CHECKBOX | SWATCH | TOGGLE
├── filterOrder  0..1000              ← position in filter panel (low = first)
├── productId    UUID | null          ← null = global; non-null = product-specific
└── options[]    AttributeOption[]    ← only for STRING / LIST / BOOLEAN

AttributeOption
├── id        UUID
├── code      auto-generated short code
├── label     "Teak"
├── slug      "teak"                  ← appears in storefront URLs (?material=teak)
├── swatchHex "#5C3A21" | null        ← only used when displayType = SWATCH
└── sortOrder 0..N                   ← display order within the facet
```

### Relationships

```
AttributeDefinition ──< AttributeOption
AttributeDefinition ──< AttributeValue   (actual values assigned to a product/variant)
Product             ──< AttributeValue
Variant             ──< AttributeValue
```

---

## Attribute Types

| Type      | Description                    | Supports Options? | Can Be Filterable? |
| --------- | ------------------------------ | :---------------: | :----------------: |
| `STRING`  | Free text or enumerated values |        Yes        |        Yes         |
| `LIST`    | Pick-one from a defined list   |        Yes        |        Yes         |
| `BOOLEAN` | Yes / No toggle                | Auto (one option) |        Yes         |
| `INTEGER` | Whole number (e.g. 120)        |        No         |         No         |
| `DECIMAL` | Decimal number (e.g. 2.5)      |        No         |         No         |

> `BOOLEAN` attributes automatically get a single `"true"` option on creation so the storefront
> can include/exclude products by checking whether that option is assigned.

---

## Attribute Scopes

| Scope     | Assigned to  | Example                            |
| --------- | ------------ | ---------------------------------- |
| `PRODUCT` | The product  | Material, Brand, Care Instructions |
| `VARIANT` | Each variant | Colour, Size, Finish               |

Scope affects how storefront filtering works for variant-level attributes:
a query for `?colour=navy` matches any product that has **at least one variant** with that colour,
even if other variants don't. Because of this, only **one** VARIANT-scope attribute can be filterable
at a time (see [Rules](#rules-and-constraints)).

---

## The Filterable System

An attribute definition becomes a storefront facet when **all three** conditions are met:

```
isFilterable = true
key          ≠ null          (defines the URL query param, e.g. ?material=teak)
options      has at least 1  (an empty facet is excluded from the panel)
```

The storefront filter panel is built from `GET /api/v1/catalog/listing` which internally
calls `findFacetDefinitions()` — a Prisma query that selects only definitions that satisfy all
three conditions, ordered by `filterOrder` then `name`.

### Filter Display Types

| Display Type | Renders As                         | Use For                |
| ------------ | ---------------------------------- | ---------------------- |
| `CHECKBOX`   | Multi-select checkboxes            | Material, Style, Brand |
| `SWATCH`     | Colour swatches (uses `swatchHex`) | Colour, Finish         |
| `TOGGLE`     | On/off toggle (single value)       | Boolean yes/no filters |

---

## Options

Options are the discrete, selectable values for `STRING`, `LIST`, and `BOOLEAN` attributes.

```
Attribute: Material (type=LIST, isFilterable=true, key="material")
└── Options
    ├── Teak       (slug: teak,       sortOrder: 0)
    ├── Oak        (slug: oak,        sortOrder: 1)
    └── Walnut     (slug: walnut,     sortOrder: 2)

Attribute: Colour (type=STRING, isFilterable=true, displayType=SWATCH, key="colour")
└── Options
    ├── Navy Blue  (slug: navy-blue,  swatchHex: #1B2A4A, sortOrder: 0)
    ├── Forest     (slug: forest,     swatchHex: #2D4A35, sortOrder: 1)
    └── Natural    (slug: natural,    swatchHex: #D4C5A9, sortOrder: 2)
```

Options serve **two purposes**:

1. **Product data integrity** — when a product assigns a value to a LIST attribute, it picks from
   these options. This keeps data consistent (no free-text typos).
2. **Storefront filters** — when `isFilterable = true`, these options are the clickable filter
   choices the shopper sees.

> Options are always useful for LIST/STRING types, regardless of `isFilterable`.
> The filterable flag only controls whether they surface in the filter panel.

---

## Admin Console Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    /attributes (page.tsx)                           │
│                                                                     │
│  Server Component — fetches initial data via safeApiCall()          │
│  Passes initialData + meta down to <AttributeListView>              │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  <AttributeListView>  (Client Component)            │
│                                                                     │
│  useAttributeList(initialData, initialMeta)                         │
│  ├── useDebounce(searchQuery, 300ms)                                 │
│  ├── useDebounce(scopeFilter, 150ms)                                 │
│  ├── useDebounce(typeFilter,  150ms)                                 │
│  └── fetchAttributes() → GET /api/attributes (BFF, cache:no-store)  │
│                                                                     │
│  createAttributeColumns({ onEdit, onDelete })                       │
│  <DataTable columns={columns} data={attributes} ... />              │
│                                                                     │
│  Toolbar:                                                           │
│  ├── Search input                                                   │
│  ├── Scope filter (PRODUCT / VARIANT)                               │
│  ├── Type filter  (STRING / LIST / ...)                             │
│  ├── Clear Filters                                                  │
│  └── [+ New Attribute] → opens <NewAttributeDialog>                 │
│                                                                     │
│  Bulk selection bar (appears when rows are selected):               │
│  ├── "{n} attributes selected"                                      │
│  ├── 🗑 Delete selected → opens bulk <DeleteAttributeDialog>        │
│  └── Deselect all                                                   │
└───────────────┬──────────────────┬─────────────────────────────────┘
                │                  │
         onEdit │           onDelete│
                ▼                  ▼
┌───────────────────────┐  ┌───────────────────────────────────────┐
│  <AttributeDetailView> │  │  <DeleteAttributeDialog>              │
│  (right-side Drawer)  │  │                                       │
│                       │  │  Single mode: confirm delete by name  │
│  RHF + Zod validation │  │  Bulk mode:   confirm delete by count  │
│  ├── Edit: name, unit │  │                                       │
│  ├── Toggle filterable│  │  Uses Promise.allSettled for bulk;    │
│  ├── Display type     │  │  shows partial-failure toast          │
│  ├── Filter order     │  │                                       │
│  └── Options panel    │  │  Calls revalidateByTag("attributes")  │
│      (LIST / STRING)  │  │  after delete                        │
│      ├── Swatch field │  └───────────────────────────────────────┘
│      │   (SWATCH only)│
│      └── Existing list│
└───────────────────────┘
```

### Cache Invalidation

Every mutation (create, update, delete) ends with:

```ts
await revalidateByTag('attributes'); // src/lib/cache.ts — uses Next.js updateTag()
```

This immediately invalidates the `"attributes"` tag in the Next.js Data Cache, so the server
component at `/attributes` serves fresh data on the next navigation. The BFF route
(`/api/attributes`) uses `cache: 'no-store'` to always go through to the core API.

```
Mutation completes
       │
       ▼
revalidateByTag("attributes")   ← Server Action (cache.ts)
       │
       ▼
Next.js Data Cache invalidated for tag "attributes"
       │
       ▼
Next navigation to /attributes fetches fresh data from core
```

---

## Storefront Filter Flow

```
Shopper visits /products?material=teak&colour=navy-blue
       │
       ▼
┌─────────────────────────────────────────────────────────┐
│  Catalog Listing Service (storefront BFF or page)       │
│                                                         │
│  GET /api/v1/catalog/listing                            │
│  ├── Parses ?material=teak&colour=navy-blue             │
│  ├── Calls findFacetDefinitions()  ← build filter panel │
│  └── Calls findPageAndAggregates() ← products + counts  │
└──────────────────┬──────────────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        ▼                     ▼
┌───────────────────┐  ┌──────────────────────────────────────┐
│ findFacetDefs()   │  │  findPageAndAggregates()             │
│                   │  │                                      │
│ WHERE:            │  │  Raw SQL via listingPageQuery()      │
│  isFilterable=true│  │  and listingAggregateQuery()         │
│  productId=null   │  │                                      │
│  key != null      │  │  Joins AttributeValue → Definition   │
│  options.some({}) │  │  filters by active filter keys       │
│                   │  │  returns products + option counts    │
│ ORDER BY:         │  └──────────────────────────────────────┘
│  filterOrder asc  │
│  name asc         │
│                   │
│ Returns facets    │
│ with options[]    │
└───────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────┐
│  Storefront renders filter panel                        │
│                                                         │
│  Material                          Colour               │
│  ☐ Oak (12)                        ○ Navy  (8)          │
│  ☑ Teak (7)                        ○ Forest (5)         │
│  ☐ Walnut (3)                      ● Natural (11)       │
│                                                         │
│  Active filters build URL:                              │
│  /products?material=teak&colour=natural                 │
└─────────────────────────────────────────────────────────┘
```

### How a Product Matches a Filter

```
Product "Sula Chair"
├── AttributeValue: material = "teak"    (PRODUCT scope)
└── Variants:
    ├── Variant A: colour = "navy-blue"  (VARIANT scope)
    └── Variant B: colour = "natural"   (VARIANT scope)

Query: ?material=teak&colour=natural
→ "Sula Chair" MATCHES (has teak AND has at least one variant with natural)
```

---

## Backend Architecture

```
timmbr-core
└── src/product/attribute/
    ├── controllers/
    │   └── attribute-definition.admin.controller.ts
    │       ├── GET    /api/v1/admin/attribute-definitions
    │       ├── GET    /api/v1/admin/attribute-definitions/:id
    │       ├── POST   /api/v1/admin/attribute-definitions
    │       ├── PATCH  /api/v1/admin/attribute-definitions/:id  ← update()
    │       └── PUT    /api/v1/admin/attribute-definitions/:id  ← updatePut()
    │                  (both call service.update — separate methods required
    │                   because NestJS/TS decorators are bottom-up and stacking
    │                   @Put + @Patch on one method only registers the last one)
    │
    ├── services/
    │   └── attribute-definition.service.ts
    │       ├── create()   — name-uniqueness check, assertFilterRules(), Prisma create
    │       ├── getAll()   — paginated with dynamic sortBy/sortOrder
    │       ├── getById()  — throws 404 if not found
    │       ├── update()   — immutable field guards, assertFilterRules(), Prisma update
    │       ├── delete()   — countUsage() guard (cannot delete if in use by products)
    │       └── assertFilterRules()  — see Rules section
    │
    ├── repositories/
    │   └── attribute-definition.repository.ts
    │       ├── findPaginated(where, page, limit, sortBy, sortOrder)
    │       ├── findByName(name, productId)
    │       ├── findGlobalByKey(key)
    │       ├── countFilterableVariantScoped(excludeId?)
    │       └── countUsage(id)  ← counts AttributeValue rows
    │
    ├── dto/
    │   ├── create-attribute-definition.dto.ts
    │   ├── update-attribute-definition.dto.ts
    │   └── get-attribute-definitions-query.dto.ts
    │       └── sortBy: 'createdAt'|'name'|'filterOrder' (default: 'createdAt' desc)
    │
    └── mappers/
        └── attribute.mapper.ts  → AttributeDefinitionResponseDto

src/catalog/
└── listing.repository.ts
    └── findFacetDefinitions()
        WHERE isFilterable=true AND productId=null
              AND key != null AND options.some({})
        ORDER BY filterOrder asc, name asc
```

### Request Lifecycle: Creating an Attribute

```
Console                          BFF (Next.js)                timmbr-core (NestJS)
  │                                    │                              │
  │  POST /api/attributes              │                              │
  ├──────────────────────────────────► │                              │
  │                                    │  POST /api/v1/admin/         │
  │                                    │  attribute-definitions       │
  │                                    ├─────────────────────────────►│
  │                                    │                              │ assertFilterRules()
  │                                    │                              │ findByName() uniqueness
  │                                    │                              │ prisma.create()
  │                                    │◄─────────────────────────────┤
  │◄───────────────────────────────────┤  201 AttributeDefinition     │
  │                                    │                              │
  │  revalidateByTag("attributes")     │                              │
  │  (Server Action → updateTag)       │                              │
  │                                    │                              │
  │  toast.success(...)                │                              │
```

---

## Rules and Constraints

These rules are enforced in `assertFilterRules()` in the service:

### Filter Rules

| Rule                                                                  | Enforcement                            |
| --------------------------------------------------------------------- | -------------------------------------- |
| Only **global** attributes (`productId = null`) can be filterable     | Throws `AttributeFilterRuleException`  |
| A filterable attribute **must have a `key`**                          | Throws `AttributeFilterRuleException`  |
| Only `STRING`, `LIST`, `BOOLEAN` types can be filterable              | Throws `AttributeFilterRuleException`  |
| At most **one** `VARIANT`-scope attribute can be filterable at a time | `countFilterableVariantScoped()` check |
| The `key` must not collide with reserved listing query params         | `RESERVED_FILTER_KEYS` set check       |

### Immutability Rules

| Field   | Rule                                                                                         |
| ------- | -------------------------------------------------------------------------------------------- |
| `type`  | Cannot change if the attribute already has values assigned to products                       |
| `scope` | Cannot change if the attribute already has values assigned to products                       |
| `key`   | Set-once — once a non-null key is saved, it cannot be changed (storefront URLs depend on it) |

### Deletion Rule

An attribute definition cannot be deleted if `countUsage()` returns > 0 (i.e. any product or variant has an `AttributeValue` that references it). The admin sees an error; for bulk deletes, partial success is reported via toast.

### BOOLEAN Auto-Option

When a global `BOOLEAN` attribute is created, the service automatically creates one option:

```ts
{ label: "Yes", slug: "true", code: "boolean-true", sortOrder: 0 }
```

This lets the storefront filter for "has this attribute" without admin manually adding options.

---

## Quick Reference: Global vs Product-Specific Attributes

| Feature                  | Global (`productId = null`) | Product-Specific (`productId = uuid`) |
| ------------------------ | :-------------------------: | :-----------------------------------: |
| Can be filterable        |             Yes             |                  No                   |
| Can have a `key`         |             Yes             |                  No                   |
| Appears in storefront    |  Yes (if filterable + key)  |                  No                   |
| Shared across products   |             Yes             |        No (only that product)         |
| Created in admin console |             Yes             |         API only (no UI yet)          |

> The admin console only creates global attributes. Product-specific attributes are a
> lower-level concept used programmatically for bespoke product metadata.
