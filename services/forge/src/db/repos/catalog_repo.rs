use crate::db::models::catalog::{
    AttributeDefinitionDb, AttributeOptionDb, BrandDb, CategoryDb, ProductDb, ProductVariantDb,
};
use crate::db::models::import::{ImageAction, ImportMode};
use crate::error::{ForgeError, ForgeResult};
use rust_decimal::Decimal;
use sqlx::{PgPool, Postgres, Transaction};
use std::collections::HashMap;
use tracing::{debug, info};
use uuid::Uuid;

#[derive(Clone)]
pub struct CatalogRepository {
    pool: PgPool,
}

#[derive(Debug, Clone)]
pub struct ProductGroupWriteParams {
    pub import_id: Uuid,
    pub admin_id: String,
    pub mode: ImportMode,
    pub external_ref: Option<String>,
    pub slug: String,
    pub title: String,
    pub description: Option<String>,
    pub short_description: String,
    pub status: String,
    pub hsn_code: Option<String>,
    pub gst_rate: Decimal,
    pub brand_id: Option<String>,
    pub category_id: String,
    pub image_action: ImageAction,
    pub product_uploaded_images: Vec<String>, // Storage keys in R2 media bucket
    pub product_attributes: HashMap<String, AttributeAssignmentData>,
    pub variants: Vec<VariantWriteParams>,
}

#[derive(Debug, Clone)]
pub struct AttributeAssignmentData {
    pub definition_id: String,
    pub raw_value: String,
    pub option_ids: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct VariantWriteParams {
    pub sku: String,
    pub price: Decimal,
    pub compare_at_price: Option<Decimal>,
    pub currency: String,
    pub status: String,
    pub is_default: bool,
    pub inventory: Option<i32>,
    pub default_inventory: i32,
    pub uploaded_images: Vec<String>, // Storage keys in R2 media bucket
    pub attributes: HashMap<String, AttributeAssignmentData>,
}

impl CatalogRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    pub fn pool(&self) -> &PgPool {
        &self.pool
    }

    pub async fn find_category(&self, slug_or_name: &str) -> ForgeResult<Option<CategoryDb>> {
        let needle = slug_or_name.trim();
        let rows = sqlx::query_as::<_, CategoryDb>(
            r#"
            SELECT id, name, slug, status::text as status
            FROM "Category"
            WHERE (LOWER(slug) = LOWER($1) OR LOWER(name) = LOWER($1))
              AND status = 'ACTIVE'
            LIMIT 2
            "#,
        )
        .bind(needle)
        .fetch_all(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        if rows.len() > 1 {
            return Err(ForgeError::Validation(format!(
                "Ambiguous category match for '{needle}'. Please specify exact category slug."
            )));
        }

        Ok(rows.into_iter().next())
    }

    pub async fn find_brand(&self, slug_or_name: &str) -> ForgeResult<Option<BrandDb>> {
        let needle = slug_or_name.trim();
        let rows = sqlx::query_as::<_, BrandDb>(
            r#"
            SELECT id, name, slug, status::text as status
            FROM "Brand"
            WHERE (LOWER(slug) = LOWER($1) OR LOWER(name) = LOWER($1))
              AND status = 'ACTIVE'
            LIMIT 2
            "#,
        )
        .bind(needle)
        .fetch_all(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        if rows.len() > 1 {
            return Err(ForgeError::Validation(format!(
                "Ambiguous brand match for '{needle}'. Please specify exact brand slug."
            )));
        }

        Ok(rows.into_iter().next())
    }

    pub async fn find_attribute_definition(
        &self,
        key_or_name: &str,
        scope: &str,
    ) -> ForgeResult<Option<AttributeDefinitionDb>> {
        let needle = key_or_name.trim();
        let row = sqlx::query_as::<_, AttributeDefinitionDb>(
            r#"
            SELECT d.id, d.name, d.type::text as type, d.unit, d.scope::text as scope, d.key,
                   EXISTS(SELECT 1 FROM "AttributeOption" o WHERE o."definitionId" = d.id) as has_options
            FROM "AttributeDefinition" d
            WHERE (LOWER(d.key) = LOWER($1) OR LOWER(d.name) = LOWER($1))
              AND d.scope = $2::"AttributeScope"
            LIMIT 1
            "#,
        )
        .bind(needle)
        .bind(scope)
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(row)
    }

    pub async fn has_attribute_options(&self, definition_id: &str) -> ForgeResult<bool> {
        let exists: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM "AttributeOption" WHERE "definitionId" = $1
            )
            "#,
        )
        .bind(definition_id)
        .fetch_one(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(exists)
    }

    pub async fn find_attribute_option(
        &self,
        definition_id: &str,
        slug_or_label: &str,
    ) -> ForgeResult<Option<AttributeOptionDb>> {
        let needle = slug_or_label.trim();
        let row = sqlx::query_as::<_, AttributeOptionDb>(
            r#"
            SELECT id, code, "definitionId", label, slug
            FROM "AttributeOption"
            WHERE "definitionId" = $1
              AND (LOWER(slug) = LOWER($2) OR LOWER(label) = LOWER($2))
            LIMIT 1
            "#,
        )
        .bind(definition_id)
        .bind(needle)
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(row)
    }

    pub async fn find_product_by_external_ref(
        &self,
        source: &str,
        external_id: &str,
    ) -> ForgeResult<Option<ProductDb>> {
        let row = sqlx::query_as::<_, ProductDb>(
            r#"
            SELECT p.id, p.title, p.slug, p.description, p."shortDescription",
                   p.status::text as status, p."hsnCode", p."gstRate", p."brandId",
                   p."categoryId", p."createdAt", p."updatedAt"
            FROM "Product" p
            JOIN product_external_references r ON p.id = r.product_id
            WHERE r.source = $1 AND r.external_id = $2
            LIMIT 1
            "#,
        )
        .bind(source)
        .bind(external_id)
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(row)
    }

    pub async fn find_product_by_slug(&self, slug: &str) -> ForgeResult<Option<ProductDb>> {
        let row = sqlx::query_as::<_, ProductDb>(
            r#"
            SELECT id, title, slug, description, "shortDescription",
                   status::text as status, "hsnCode", "gstRate", "brandId",
                   p."categoryId", p."createdAt", p."updatedAt"
            FROM "Product" p
            WHERE LOWER(slug) = LOWER($1)
            LIMIT 1
            "#,
        )
        .bind(slug.trim())
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(row)
    }

    pub async fn find_variant_by_sku(&self, sku: &str) -> ForgeResult<Option<ProductVariantDb>> {
        let row = sqlx::query_as::<_, ProductVariantDb>(
            r#"
            SELECT id, "productId", sku, price, "isDefault",
                   status::text as status, currency, "compareAtPrice"
            FROM "ProductVariant"
            WHERE LOWER(sku) = LOWER($1)
            LIMIT 1
            "#,
        )
        .bind(sku.trim())
        .fetch_optional(&self.pool)
        .await
        .map_err(ForgeError::Database)?;

        Ok(row)
    }

    /// Execute a product group within an isolated database transaction
    pub async fn execute_product_group(
        &self,
        params: ProductGroupWriteParams,
    ) -> ForgeResult<String> {
        let mut tx = self.pool.begin().await.map_err(ForgeError::Database)?;

        // 1. Resolve or verify existing product
        let mut existing_product = None;
        if let Some(ext_ref) = &params.external_ref {
            existing_product = sqlx::query_as::<_, ProductDb>(
                r#"
                SELECT p.id, p.title, p.slug, p.description, p."shortDescription",
                       p.status::text as status, p."hsnCode", p."gstRate", p."brandId",
                       p."categoryId", p."createdAt", p."updatedAt"
                FROM "Product" p
                JOIN product_external_references r ON p.id = r.product_id
                WHERE r.source = 'DEFAULT' AND r.external_id = $1
                LIMIT 1
                "#,
            )
            .bind(ext_ref)
            .fetch_optional(&mut *tx)
            .await
            .map_err(ForgeError::Database)?;
        }

        if existing_product.is_none() {
            existing_product = sqlx::query_as::<_, ProductDb>(
                r#"
                SELECT id, title, slug, description, "shortDescription",
                       status::text as status, "hsnCode", "gstRate", "brandId",
                       "categoryId", "createdAt", "updatedAt"
                FROM "Product"
                WHERE LOWER(slug) = LOWER($1)
                LIMIT 1
                "#,
            )
            .bind(&params.slug)
            .fetch_optional(&mut *tx)
            .await
            .map_err(ForgeError::Database)?;
        }

        let is_existing_product = existing_product.is_some();

        let product_id = match (params.mode, existing_product) {
            (ImportMode::CreateOnly, Some(existing)) => {
                return Err(ForgeError::Validation(format!(
                    "Product with slug '{}' already exists (Mode: CREATE_ONLY)",
                    existing.slug
                )));
            }
            (ImportMode::UpdateOnly, None) => {
                return Err(ForgeError::Validation(format!(
                    "Product with slug '{}' not found (Mode: UPDATE_ONLY)",
                    params.slug
                )));
            }
            (ImportMode::CreateOnly, None) | (ImportMode::Upsert, None) => {
                // Insert new product
                let new_id = Uuid::new_v4().to_string();
                sqlx::query(
                    r#"
                    INSERT INTO "Product" (
                        id, title, slug, description, "shortDescription", status,
                        "hsnCode", "gstRate", "brandId", "categoryId", "createdAt", "updatedAt"
                    )
                    VALUES ($1, $2, $3, $4, $5, $6::"ProductStatus", $7, $8, $9, $10, NOW(), NOW())
                    "#,
                )
                .bind(&new_id)
                .bind(&params.title)
                .bind(&params.slug)
                .bind(&params.description)
                .bind(&params.short_description)
                .bind(&params.status)
                .bind(&params.hsn_code)
                .bind(params.gst_rate)
                .bind(&params.brand_id)
                .bind(&params.category_id)
                .execute(&mut *tx)
                .await
                .map_err(ForgeError::Database)?;

                new_id
            }
            (ImportMode::UpdateOnly, Some(existing)) | (ImportMode::Upsert, Some(existing)) => {
                // Update existing product: preserve omitted fields
                let title = if params.title.trim().is_empty() {
                    existing.title
                } else {
                    params.title
                };
                let desc = if params.description.is_some() {
                    params.description
                } else {
                    existing.description
                };
                let short_desc = if params.short_description.trim().is_empty() {
                    existing.short_description
                } else {
                    params.short_description
                };
                let hsn = if params.hsn_code.is_some() {
                    params.hsn_code
                } else {
                    existing.hsn_code
                };
                let brand = if params.brand_id.is_some() {
                    params.brand_id
                } else {
                    existing.brand_id
                };

                sqlx::query(
                    r#"
                    UPDATE "Product"
                    SET title = $2,
                        description = $3,
                        "shortDescription" = $4,
                        "hsnCode" = $5,
                        "gstRate" = $6,
                        "brandId" = $7,
                        "categoryId" = $8,
                        status = $9::"ProductStatus",
                        "updatedAt" = NOW()
                    WHERE id = $1
                    "#,
                )
                .bind(&existing.id)
                .bind(&title)
                .bind(&desc)
                .bind(&short_desc)
                .bind(&hsn)
                .bind(params.gst_rate)
                .bind(&brand)
                .bind(&params.category_id)
                .bind(&params.status)
                .execute(&mut *tx)
                .await
                .map_err(ForgeError::Database)?;

                existing.id
            }
        };

        // 2. Link external reference if provided
        if let Some(ext_ref) = &params.external_ref {
            let ref_id = Uuid::new_v4();
            sqlx::query(
                r#"
                INSERT INTO product_external_references (
                    id, source, external_id, product_id, created_at, updated_at
                )
                VALUES ($1, 'DEFAULT', $2, $3, NOW(), NOW())
                ON CONFLICT (source, external_id) DO UPDATE
                SET product_id = EXCLUDED.product_id,
                    updated_at = NOW()
                "#,
            )
            .bind(ref_id)
            .bind(ext_ref)
            .bind(&product_id)
            .execute(&mut *tx)
            .await
            .map_err(ForgeError::Database)?;
        }

        // 3. Process Variants
        let any_explicit_default = params.variants.iter().any(|x| x.is_default);

        let mut has_default = false;
        for (idx, v) in params.variants.iter().enumerate() {
            let is_this_default = if v.is_default {
                if has_default {
                    return Err(ForgeError::Validation(format!(
                        "Multiple default variants specified for product '{}'",
                        params.slug
                    )));
                }
                has_default = true;
                true
            } else if !is_existing_product && !has_default && idx == 0 && !any_explicit_default {
                // For a new product: if no variant has is_default = true, make first variant default
                has_default = true;
                true
            } else {
                false
            };

            // Check if variant exists
            let existing_var = sqlx::query_as::<_, ProductVariantDb>(
                r#"
                SELECT id, "productId", sku, price, "isDefault",
                       status::text as status, currency, "compareAtPrice"
                FROM "ProductVariant"
                WHERE LOWER(sku) = LOWER($1)
                LIMIT 1
                "#,
            )
            .bind(&v.sku)
            .fetch_optional(&mut *tx)
            .await
            .map_err(ForgeError::Database)?;

            let variant_id = match (params.mode, existing_var) {
                (ImportMode::CreateOnly, Some(_)) => {
                    return Err(ForgeError::Validation(format!(
                        "Variant SKU '{}' already exists (Mode: CREATE_ONLY)",
                        v.sku
                    )));
                }
                (ImportMode::UpdateOnly, None) => {
                    return Err(ForgeError::Validation(format!(
                        "Variant SKU '{}' not found (Mode: UPDATE_ONLY)",
                        v.sku
                    )));
                }
                (ImportMode::CreateOnly, None) | (ImportMode::Upsert, None) => {
                    let new_var_id = Uuid::new_v4().to_string();
                    if is_this_default {
                        // Clear existing default variants for this product
                        sqlx::query(
                            r#"
                            UPDATE "ProductVariant"
                            SET "isDefault" = false
                            WHERE "productId" = $1
                            "#,
                        )
                        .bind(&product_id)
                        .execute(&mut *tx)
                        .await
                        .map_err(ForgeError::Database)?;
                    }

                    sqlx::query(
                        r#"
                        INSERT INTO "ProductVariant" (
                            id, "productId", sku, price, "isDefault", status, currency,
                            "compareAtPrice", "createdAt", "updatedAt"
                        )
                        VALUES ($1, $2, $3, $4, $5, $6::"VariantStatus", $7, $8, NOW(), NOW())
                        "#,
                    )
                    .bind(&new_var_id)
                    .bind(&product_id)
                    .bind(&v.sku)
                    .bind(v.price)
                    .bind(is_this_default)
                    .bind(&v.status)
                    .bind(&v.currency)
                    .bind(v.compare_at_price)
                    .execute(&mut *tx)
                    .await
                    .map_err(ForgeError::Database)?;

                    // Create Inventory for new variant
                    let initial_stock = v.inventory.unwrap_or(v.default_inventory);
                    let inv_id = Uuid::new_v4().to_string();
                    sqlx::query(
                        r#"
                        INSERT INTO "Inventory" (
                            id, "variantId", quantity, "reservedQuantity", "updatedAt"
                        )
                        VALUES ($1, $2, $3, 0, NOW())
                        "#,
                    )
                    .bind(&inv_id)
                    .bind(&new_var_id)
                    .bind(initial_stock)
                    .execute(&mut *tx)
                    .await
                    .map_err(ForgeError::Database)?;

                    // Insert initial inventory transaction
                    let tx_id = Uuid::new_v4().to_string();
                    sqlx::query(
                        r#"
                        INSERT INTO "InventoryTransaction" (
                            id, "inventoryId", type, quantity, "quantityBefore", "quantityAfter",
                            reason, "referenceType", "referenceId", "createdBy", "createdAt"
                        )
                        VALUES ($1, $2, 'ADJUSTMENT'::"InventoryTransactionType", $3, 0, $3,
                                'Initial product import stock', 'PRODUCT_IMPORT', $4, $5, NOW())
                        "#,
                    )
                    .bind(&tx_id)
                    .bind(&inv_id)
                    .bind(initial_stock)
                    .bind(params.import_id.to_string())
                    .bind(&params.admin_id)
                    .execute(&mut *tx)
                    .await
                    .map_err(ForgeError::Database)?;

                    new_var_id
                }
                (ImportMode::UpdateOnly, Some(existing)) | (ImportMode::Upsert, Some(existing)) => {
                    if is_this_default {
                        sqlx::query(
                            r#"
                            UPDATE "ProductVariant"
                            SET "isDefault" = false
                            WHERE "productId" = $1
                            "#,
                        )
                        .bind(&product_id)
                        .execute(&mut *tx)
                        .await
                        .map_err(ForgeError::Database)?;
                    }

                    sqlx::query(
                        r#"
                        UPDATE "ProductVariant"
                        SET price = $2,
                            "compareAtPrice" = COALESCE($3, "compareAtPrice"),
                            currency = $4,
                            status = $5::"VariantStatus",
                            "isDefault" = $6,
                            "updatedAt" = NOW()
                        WHERE id = $1
                        "#,
                    )
                    .bind(&existing.id)
                    .bind(v.price)
                    .bind(v.compare_at_price)
                    .bind(&v.currency)
                    .bind(&v.status)
                    .bind(if is_this_default {
                        true
                    } else if any_explicit_default {
                        false
                    } else {
                        existing.is_default
                    })
                    .execute(&mut *tx)
                    .await
                    .map_err(ForgeError::Database)?;

                    // If explicit inventory supplied, update inventory safely with row lock
                    if let Some(target_qty) = v.inventory {
                        let inv_row = sqlx::query_as::<_, (String, i32, i32)>(
                            r#"
                            SELECT id, quantity, "reservedQuantity"
                            FROM "Inventory"
                            WHERE "variantId" = $1
                            FOR UPDATE
                            "#,
                        )
                        .bind(&existing.id)
                        .fetch_optional(&mut *tx)
                        .await
                        .map_err(ForgeError::Database)?;

                        if let Some((inv_id, cur_qty, reserved_qty)) = inv_row {
                            if target_qty < reserved_qty {
                                return Err(ForgeError::Validation(format!(
                                    "Cannot set inventory of SKU '{}' to {} because {} units are currently reserved",
                                    v.sku, target_qty, reserved_qty
                                )));
                            }

                            let diff = target_qty - cur_qty;
                            if diff != 0 {
                                sqlx::query(
                                    r#"
                                    UPDATE "Inventory"
                                    SET quantity = $2,
                                        "updatedAt" = NOW()
                                    WHERE id = $1
                                    "#,
                                )
                                .bind(&inv_id)
                                .bind(target_qty)
                                .execute(&mut *tx)
                                .await
                                .map_err(ForgeError::Database)?;

                                let tx_id = Uuid::new_v4().to_string();
                                sqlx::query(
                                    r#"
                                    INSERT INTO "InventoryTransaction" (
                                        id, "inventoryId", type, quantity, "quantityBefore",
                                        "quantityAfter", reason, "referenceType", "referenceId",
                                        "createdBy", "createdAt"
                                    )
                                    VALUES ($1, $2, 'ADJUSTMENT'::"InventoryTransactionType", $3, $4, $5,
                                            'Product import inventory update', 'PRODUCT_IMPORT', $6, $7, NOW())
                                    "#,
                                )
                                .bind(&tx_id)
                                .bind(&inv_id)
                                .bind(diff)
                                .bind(cur_qty)
                                .bind(target_qty)
                                .bind(params.import_id.to_string())
                                .bind(&params.admin_id)
                                .execute(&mut *tx)
                                .await
                                .map_err(ForgeError::Database)?;
                            }
                        }
                    }

                    existing.id
                }
            };

            // Variant image associations
            Self::apply_variant_images(
                &mut tx,
                &product_id,
                &variant_id,
                &v.uploaded_images,
                params.image_action,
            )
            .await?;

            // Variant attributes
            Self::apply_attributes(&mut tx, None, Some(&variant_id), &v.attributes).await?;
        }

        // 4. Product Image Associations
        Self::apply_product_images(
            &mut tx,
            &product_id,
            &params.product_uploaded_images,
            params.image_action,
        )
        .await?;

        // 5. Product Attributes
        Self::apply_attributes(&mut tx, Some(&product_id), None, &params.product_attributes)
            .await?;

        tx.commit().await.map_err(ForgeError::Database)?;
        info!(product_id = %product_id, slug = %params.slug, "Product group transaction successfully committed");
        Ok(product_id)
    }

    async fn apply_product_images(
        tx: &mut Transaction<'_, Postgres>,
        product_id: &str,
        keys: &[String],
        action: ImageAction,
    ) -> ForgeResult<()> {
        if keys.is_empty() && action != ImageAction::Replace {
            return Ok(());
        }

        if action == ImageAction::Replace {
            sqlx::query(
                r#"
                DELETE FROM "ProductImage"
                WHERE "productId" = $1 AND "variantId" IS NULL
                "#,
            )
            .bind(product_id)
            .execute(&mut **tx)
            .await
            .map_err(ForgeError::Database)?;
        }

        let existing_count: i64 = sqlx::query_scalar(
            r#"
            SELECT COUNT(*) FROM "ProductImage"
            WHERE "productId" = $1 AND "variantId" IS NULL
            "#,
        )
        .bind(product_id)
        .fetch_one(&mut **tx)
        .await
        .map_err(ForgeError::Database)?;

        for (idx, key) in keys.iter().enumerate() {
            let img_id = Uuid::new_v4().to_string();
            let is_primary = existing_count == 0 && idx == 0;
            let sort_order = (existing_count as i32) + (idx as i32);

            sqlx::query(
                r#"
                INSERT INTO "ProductImage" (
                    id, "productId", "variantId", "storageKey", "sortOrder", "isPrimary",
                    "createdAt", "updatedAt"
                )
                VALUES ($1, $2, NULL, $3, $4, $5, NOW(), NOW())
                "#,
            )
            .bind(&img_id)
            .bind(product_id)
            .bind(key)
            .bind(sort_order)
            .bind(is_primary)
            .execute(&mut **tx)
            .await
            .map_err(ForgeError::Database)?;
        }

        Ok(())
    }

    async fn apply_variant_images(
        tx: &mut Transaction<'_, Postgres>,
        product_id: &str,
        variant_id: &str,
        keys: &[String],
        action: ImageAction,
    ) -> ForgeResult<()> {
        if keys.is_empty() && action != ImageAction::Replace {
            return Ok(());
        }

        if action == ImageAction::Replace {
            sqlx::query(
                r#"
                DELETE FROM "ProductImage"
                WHERE "variantId" = $1
                "#,
            )
            .bind(variant_id)
            .execute(&mut **tx)
            .await
            .map_err(ForgeError::Database)?;
        }

        let existing_count: i64 = sqlx::query_scalar(
            r#"
            SELECT COUNT(*) FROM "ProductImage"
            WHERE "variantId" = $1
            "#,
        )
        .bind(variant_id)
        .fetch_one(&mut **tx)
        .await
        .map_err(ForgeError::Database)?;

        for (idx, key) in keys.iter().enumerate() {
            let img_id = Uuid::new_v4().to_string();
            let sort_order = (existing_count as i32) + (idx as i32);

            sqlx::query(
                r#"
                INSERT INTO "ProductImage" (
                    id, "productId", "variantId", "storageKey", "sortOrder", "isPrimary",
                    "createdAt", "updatedAt"
                )
                VALUES ($1, $2, $3, $4, $5, false, NOW(), NOW())
                "#,
            )
            .bind(&img_id)
            .bind(product_id)
            .bind(variant_id)
            .bind(key)
            .bind(sort_order)
            .execute(&mut **tx)
            .await
            .map_err(ForgeError::Database)?;
        }

        Ok(())
    }

    async fn apply_attributes(
        tx: &mut Transaction<'_, Postgres>,
        product_id: Option<&str>,
        variant_id: Option<&str>,
        attrs: &HashMap<String, AttributeAssignmentData>,
    ) -> ForgeResult<()> {
        for data in attrs.values() {
            // Delete existing attribute value for this definition
            if let Some(pid) = product_id {
                sqlx::query(
                    r#"
                    DELETE FROM "AttributeValue"
                    WHERE "productId" = $1 AND "definitionId" = $2
                    "#,
                )
                .bind(pid)
                .bind(&data.definition_id)
                .execute(&mut **tx)
                .await
                .map_err(ForgeError::Database)?;
            } else if let Some(vid) = variant_id {
                sqlx::query(
                    r#"
                    DELETE FROM "AttributeValue"
                    WHERE "variantId" = $1 AND "definitionId" = $2
                    "#,
                )
                .bind(vid)
                .bind(&data.definition_id)
                .execute(&mut **tx)
                .await
                .map_err(ForgeError::Database)?;
            }

            let val_id = Uuid::new_v4().to_string();
            sqlx::query(
                r#"
                INSERT INTO "AttributeValue" (
                    id, "definitionId", "productId", "variantId", value, "createdAt", "updatedAt"
                )
                VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
                "#,
            )
            .bind(&val_id)
            .bind(&data.definition_id)
            .bind(product_id)
            .bind(variant_id)
            .bind(&data.raw_value)
            .execute(&mut **tx)
            .await
            .map_err(ForgeError::Database)?;

            // Link options if option-based
            for opt_id in &data.option_ids {
                sqlx::query(
                    r#"
                    INSERT INTO "AttributeValueOption" (
                        "attributeValueId", "optionId"
                    )
                    VALUES ($1, $2)
                    ON CONFLICT DO NOTHING
                    "#,
                )
                .bind(&val_id)
                .bind(opt_id)
                .execute(&mut **tx)
                .await
                .map_err(ForgeError::Database)?;
            }
        }

        Ok(())
    }
}
