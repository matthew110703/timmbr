use crate::config::ProcessingLimits;
use crate::db::models::catalog::{
    AttributeDefinitionDb, AttributeOptionDb, BrandDb, CategoryDb, ProductStatus, VariantStatus,
};
use crate::db::models::import::{ImageAction, ImportMode, ProductImportIssue};
use crate::db::repos::catalog_repo::{AttributeAssignmentData, CatalogRepository};
use crate::error::ForgeResult;
use crate::importer::types::{ParsedProductGroup, ParsedVariant, RawImportRow};
use rust_decimal::Decimal;
use std::collections::{HashMap, HashSet};
use std::str::FromStr;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct ValidationResult {
    pub valid_groups: Vec<ValidatedGroup>,
    pub invalid_groups: Vec<InvalidGroup>,
    pub all_issues: Vec<ProductImportIssue>,
    pub total_groups: usize,
    pub valid_group_count: usize,
    pub invalid_group_count: usize,
    pub warning_count: usize,
}

#[derive(Debug, Clone)]
pub struct ValidatedGroup {
    pub group_index: usize,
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
    pub product_image_urls: Vec<String>,
    pub product_attributes: HashMap<String, AttributeAssignmentData>,
    pub variants: Vec<ValidatedVariant>,
    pub row_numbers: Vec<usize>,
}

#[derive(Debug, Clone)]
pub struct ValidatedVariant {
    pub sku: String,
    pub price: Decimal,
    pub compare_at_price: Option<Decimal>,
    pub currency: String,
    pub status: String,
    pub is_default: bool,
    pub inventory: Option<i32>,
    pub default_inventory: i32,
    pub image_urls: Vec<String>,
    pub attributes: HashMap<String, AttributeAssignmentData>,
    pub row_number: usize,
}

#[derive(Debug, Clone)]
pub struct InvalidGroup {
    pub group_index: usize,
    pub external_ref: Option<String>,
    pub slug: String,
    pub title: String,
    pub row_numbers: Vec<usize>,
    pub issues: Vec<ProductImportIssue>,
}

pub struct ImportValidator;

impl ImportValidator {
    pub async fn validate_rows(
        import_id: Uuid,
        rows: &[RawImportRow],
        _mode: ImportMode,
        default_status: &str,
        default_inventory: i32,
        limits: &ProcessingLimits,
        catalog_repo: &CatalogRepository,
    ) -> ForgeResult<ValidationResult> {
        let mut all_issues = Vec::new();

        // 1. Group rows by external_ref or slug
        let mut grouped_rows: Vec<(String, Option<String>, Vec<&RawImportRow>)> = Vec::new();
        let mut group_keys: HashMap<String, usize> = HashMap::new();

        for row in rows {
            let external_ref = row
                .fields
                .get("external_ref")
                .or_else(|| row.fields.get("external_id"))
                .cloned()
                .filter(|s| !s.trim().is_empty());

            let slug = row
                .fields
                .get("slug")
                .or_else(|| row.fields.get("product_slug"))
                .cloned()
                .unwrap_or_default()
                .trim()
                .to_lowercase();

            let group_key = if let Some(ref ext) = external_ref {
                format!("ext:{ext}")
            } else {
                format!("slug:{slug}")
            };

            if let Some(&group_idx) = group_keys.get(&group_key) {
                grouped_rows[group_idx].2.push(row);
            } else {
                let idx = grouped_rows.len();
                group_keys.insert(group_key, idx);
                grouped_rows.push((slug, external_ref, vec![row]));
            }
        }

        // 2. Check limits
        if grouped_rows.len() > limits.max_products_per_import {
            all_issues.push(ProductImportIssue {
                id: Uuid::new_v4(),
                import_id,
                group_id: None,
                row_number: 1,
                level: "ERROR".to_string(),
                code: "MAX_PRODUCTS_EXCEEDED".to_string(),
                message: format!(
                    "Import contains {} product groups, exceeding maximum allowed limit of {}",
                    grouped_rows.len(),
                    limits.max_products_per_import
                ),
                suggestion: Some("Split the file into smaller imports".to_string()),
                field: None,
                created_at: chrono::Utc::now(),
            });
        }

        // 3. Track duplicate SKUs across entire file
        let mut seen_skus: HashMap<String, usize> = HashMap::new();
        for row in rows {
            if let Some(sku) = row
                .fields
                .get("sku")
                .or_else(|| row.fields.get("variant_sku"))
            {
                let clean_sku = sku.trim().to_uppercase();
                if !clean_sku.is_empty() {
                    if let Some(prev_row) = seen_skus.get(&clean_sku) {
                        all_issues.push(ProductImportIssue {
                            id: Uuid::new_v4(),
                            import_id,
                            group_id: None,
                            row_number: row.row_number as i32,
                            level: "ERROR".to_string(),
                            code: "DUPLICATE_SKU_IN_FILE".to_string(),
                            message: format!(
                                "SKU '{clean_sku}' is duplicated in file (first seen on row {prev_row})"
                            ),
                            suggestion: Some("Ensure each variant SKU is unique across the catalog".to_string()),
                            field: Some("sku".to_string()),
                            created_at: chrono::Utc::now(),
                        });
                    } else {
                        seen_skus.insert(clean_sku, row.row_number);
                    }
                }
            }
        }

        let mut valid_groups = Vec::new();
        let mut invalid_groups = Vec::new();

        // 4. Validate each product group
        for (group_idx, (slug, external_ref, group_items)) in grouped_rows.into_iter().enumerate() {
            let mut group_issues = Vec::new();
            let row_numbers = group_items.iter().map(|r| r.row_number).collect::<Vec<_>>();
            let first_row = group_items[0];

            if slug.is_empty() {
                group_issues.push(ProductImportIssue {
                    id: Uuid::new_v4(),
                    import_id,
                    group_id: None,
                    row_number: first_row.row_number as i32,
                    level: "ERROR".to_string(),
                    code: "MISSING_PRODUCT_SLUG".to_string(),
                    message: "Product slug is required for every row".to_string(),
                    suggestion: Some(
                        "Provide a unique kebab-case slug like 'wooden-dining-chair'".to_string(),
                    ),
                    field: Some("slug".to_string()),
                    created_at: chrono::Utc::now(),
                });
            }

            let title = first_row
                .fields
                .get("title")
                .or_else(|| first_row.fields.get("product_title"))
                .cloned()
                .unwrap_or_default();

            if title.trim().is_empty() {
                group_issues.push(ProductImportIssue {
                    id: Uuid::new_v4(),
                    import_id,
                    group_id: None,
                    row_number: first_row.row_number as i32,
                    level: "ERROR".to_string(),
                    code: "MISSING_PRODUCT_TITLE".to_string(),
                    message: "Product title is required".to_string(),
                    suggestion: Some("Provide a clear title for the product".to_string()),
                    field: Some("title".to_string()),
                    created_at: chrono::Utc::now(),
                });
            }

            // Check variant count per product
            if group_items.len() > limits.max_variants_per_product {
                group_issues.push(ProductImportIssue {
                    id: Uuid::new_v4(),
                    import_id,
                    group_id: None,
                    row_number: first_row.row_number as i32,
                    level: "ERROR".to_string(),
                    code: "MAX_VARIANTS_EXCEEDED".to_string(),
                    message: format!(
                        "Product '{}' has {} variants, exceeding maximum allowed of {}",
                        slug,
                        group_items.len(),
                        limits.max_variants_per_product
                    ),
                    suggestion: Some("Reduce the number of variants per product".to_string()),
                    field: None,
                    created_at: chrono::Utc::now(),
                });
            }

            // Consistency checks across group items for repeated product-level fields
            let check_field_consistency = |field_name: &str, aliases: &[&str], code: &str| {
                let first_val = aliases
                    .iter()
                    .find_map(|k| first_row.fields.get(*k))
                    .map(|s| s.trim())
                    .unwrap_or_default();

                for item in &group_items[1..] {
                    let item_val = aliases
                        .iter()
                        .find_map(|k| item.fields.get(*k))
                        .map(|s| s.trim())
                        .unwrap_or_default();

                    if !item_val.is_empty() && !first_val.is_empty() && item_val != first_val {
                        return Some(ProductImportIssue {
                            id: Uuid::new_v4(),
                            import_id,
                            group_id: None,
                            row_number: item.row_number as i32,
                            level: "ERROR".to_string(),
                            code: code.to_string(),
                            message: format!(
                                "Product-level field '{field_name}' on row {} ('{item_val}') conflicts with row {} ('{first_val}')",
                                item.row_number, first_row.row_number
                            ),
                            suggestion: Some("Repeated product-level fields must match for all variants of the same product".to_string()),
                            field: Some(field_name.to_string()),
                            created_at: chrono::Utc::now(),
                        });
                    }
                }
                None
            };

            if let Some(issue) = check_field_consistency(
                "title",
                &["title", "product_title"],
                "INCONSISTENT_PRODUCT_TITLE",
            ) {
                group_issues.push(issue);
            }
            if let Some(issue) = check_field_consistency(
                "category",
                &["category", "category_slug"],
                "INCONSISTENT_PRODUCT_CATEGORY",
            ) {
                group_issues.push(issue);
            }
            if let Some(issue) = check_field_consistency(
                "brand",
                &["brand", "brand_slug"],
                "INCONSISTENT_PRODUCT_BRAND",
            ) {
                group_issues.push(issue);
            }
            if let Some(issue) =
                check_field_consistency("hsn_code", &["hsn_code"], "INCONSISTENT_PRODUCT_HSN")
            {
                group_issues.push(issue);
            }
            if let Some(issue) =
                check_field_consistency("gst_rate", &["gst_rate"], "INCONSISTENT_PRODUCT_GST")
            {
                group_issues.push(issue);
            }
            if let Some(issue) = check_field_consistency(
                "short_description",
                &["short_description"],
                "INCONSISTENT_PRODUCT_SHORT_DESC",
            ) {
                group_issues.push(issue);
            }

            // Check product-level attributes (product.*)
            for key in first_row.fields.keys() {
                if key.starts_with("product.") {
                    let first_val = first_row
                        .fields
                        .get(key)
                        .map(|s| s.trim())
                        .unwrap_or_default();
                    for item in &group_items[1..] {
                        let item_val = item.fields.get(key).map(|s| s.trim()).unwrap_or_default();
                        if !item_val.is_empty() && !first_val.is_empty() && item_val != first_val {
                            group_issues.push(ProductImportIssue {
                                id: Uuid::new_v4(),
                                import_id,
                                group_id: None,
                                row_number: item.row_number as i32,
                                level: "ERROR".to_string(),
                                code: "INCONSISTENT_PRODUCT_ATTRIBUTE".to_string(),
                                message: format!(
                                    "Product attribute '{key}' on row {} ('{item_val}') conflicts with row {} ('{first_val}')",
                                    item.row_number, first_row.row_number
                                ),
                                suggestion: Some("Product-level attributes must match for all variants of the same product".to_string()),
                                field: Some(key.clone()),
                                created_at: chrono::Utc::now(),
                            });
                        }
                    }
                }
            }

            // Category validation
            let category_str = first_row
                .fields
                .get("category")
                .or_else(|| first_row.fields.get("category_slug"))
                .cloned()
                .unwrap_or_default();

            let mut resolved_category_id = String::new();
            if category_str.trim().is_empty() {
                group_issues.push(ProductImportIssue {
                    id: Uuid::new_v4(),
                    import_id,
                    group_id: None,
                    row_number: first_row.row_number as i32,
                    level: "ERROR".to_string(),
                    code: "MISSING_CATEGORY".to_string(),
                    message: "Category is required for product".to_string(),
                    suggestion: Some(
                        "Specify an existing active category slug or name".to_string(),
                    ),
                    field: Some("category".to_string()),
                    created_at: chrono::Utc::now(),
                });
            } else {
                match catalog_repo.find_category(&category_str).await {
                    Ok(Some(cat)) => {
                        resolved_category_id = cat.id;
                    }
                    Ok(None) => {
                        group_issues.push(ProductImportIssue {
                            id: Uuid::new_v4(),
                            import_id,
                            group_id: None,
                            row_number: first_row.row_number as i32,
                            level: "ERROR".to_string(),
                            code: "CATEGORY_NOT_FOUND".to_string(),
                            message: format!(
                                "Category '{category_str}' does not exist or is not active"
                            ),
                            suggestion: Some("Verify category slug in the catalog".to_string()),
                            field: Some("category".to_string()),
                            created_at: chrono::Utc::now(),
                        });
                    }
                    Err(e) => {
                        group_issues.push(ProductImportIssue {
                            id: Uuid::new_v4(),
                            import_id,
                            group_id: None,
                            row_number: first_row.row_number as i32,
                            level: "ERROR".to_string(),
                            code: "CATEGORY_RESOLUTION_ERROR".to_string(),
                            message: e.to_string(),
                            suggestion: None,
                            field: Some("category".to_string()),
                            created_at: chrono::Utc::now(),
                        });
                    }
                }
            }

            // Brand validation (optional)
            let mut resolved_brand_id = None;
            if let Some(brand_str) = first_row
                .fields
                .get("brand")
                .or_else(|| first_row.fields.get("brand_slug"))
            {
                if !brand_str.trim().is_empty() {
                    match catalog_repo.find_brand(brand_str).await {
                        Ok(Some(b)) => {
                            resolved_brand_id = Some(b.id);
                        }
                        Ok(None) => {
                            group_issues.push(ProductImportIssue {
                                id: Uuid::new_v4(),
                                import_id,
                                group_id: None,
                                row_number: first_row.row_number as i32,
                                level: "ERROR".to_string(),
                                code: "BRAND_NOT_FOUND".to_string(),
                                message: format!(
                                    "Brand '{brand_str}' does not exist or is not active"
                                ),
                                suggestion: Some("Verify brand slug or leave empty".to_string()),
                                field: Some("brand".to_string()),
                                created_at: chrono::Utc::now(),
                            });
                        }
                        Err(e) => {
                            group_issues.push(ProductImportIssue {
                                id: Uuid::new_v4(),
                                import_id,
                                group_id: None,
                                row_number: first_row.row_number as i32,
                                level: "ERROR".to_string(),
                                code: "BRAND_RESOLUTION_ERROR".to_string(),
                                message: e.to_string(),
                                suggestion: None,
                                field: Some("brand".to_string()),
                                created_at: chrono::Utc::now(),
                            });
                        }
                    }
                }
            }

            // GST Rate
            let gst_rate = if let Some(gst_str) = first_row.fields.get("gst_rate") {
                Decimal::from_str(gst_str.trim().trim_end_matches('%')).unwrap_or(Decimal::from(18))
            } else {
                Decimal::from(18)
            };

            // Image Action
            let image_action = first_row
                .fields
                .get("image_action")
                .map(|s| ImageAction::from_str(s))
                .unwrap_or(ImageAction::Keep);

            // Product Images
            let product_image_urls = first_row
                .fields
                .get("product_image_urls")
                .or_else(|| first_row.fields.get("product_images"))
                .map(|s| {
                    s.split('|')
                        .map(|u| u.trim().to_string())
                        .filter(|u| !u.is_empty())
                        .collect()
                })
                .unwrap_or_default();

            // Product Status
            let product_status_str = first_row
                .fields
                .get("product_status")
                .or_else(|| first_row.fields.get("status"))
                .map(|s| s.as_str());

            let product_status =
                match Self::parse_product_status_field(product_status_str, default_status) {
                    Ok(ps) => ps.as_str().to_string(),
                    Err(err_msg) => {
                        group_issues.push(ProductImportIssue {
                            id: Uuid::new_v4(),
                            import_id,
                            group_id: None,
                            row_number: first_row.row_number as i32,
                            level: "ERROR".to_string(),
                            code: "INVALID_PRODUCT_STATUS".to_string(),
                            message: err_msg,
                            suggestion: Some(
                                "Set status to DRAFT, ACTIVE, or ARCHIVED".to_string(),
                            ),
                            field: Some("status".to_string()),
                            created_at: chrono::Utc::now(),
                        });
                        ProductStatus::parse(default_status)
                            .map(|p| p.as_str().to_string())
                            .unwrap_or_else(|| "DRAFT".to_string())
                    }
                };

            // Product Attributes
            let mut product_attributes = HashMap::new();
            for (key, val) in &first_row.fields {
                if let Some(attr_name) = key.strip_prefix("product.") {
                    if !val.trim().is_empty() {
                        match Self::resolve_attribute(
                            catalog_repo,
                            attr_name,
                            "PRODUCT",
                            val,
                            first_row.row_number,
                            import_id,
                        )
                        .await
                        {
                            Ok((assign_data, warnings)) => {
                                product_attributes.insert(attr_name.to_string(), assign_data);
                                group_issues.extend(warnings);
                            }
                            Err(issue) => {
                                group_issues.push(issue);
                            }
                        }
                    }
                }
            }

            // Validate Variants
            let mut validated_variants = Vec::new();
            let mut explicit_default_count = 0;

            for item in &group_items {
                let sku = item
                    .fields
                    .get("sku")
                    .or_else(|| item.fields.get("variant_sku"))
                    .cloned()
                    .unwrap_or_default()
                    .trim()
                    .to_uppercase();

                if sku.is_empty() {
                    group_issues.push(ProductImportIssue {
                        id: Uuid::new_v4(),
                        import_id,
                        group_id: None,
                        row_number: item.row_number as i32,
                        level: "ERROR".to_string(),
                        code: "MISSING_SKU".to_string(),
                        message: "Variant SKU is required".to_string(),
                        suggestion: Some(
                            "Provide a unique SKU string like 'WC-BLK-01'".to_string(),
                        ),
                        field: Some("sku".to_string()),
                        created_at: chrono::Utc::now(),
                    });
                }

                // Price
                let price_str = item.fields.get("price").cloned().unwrap_or_default();
                let price = match Decimal::from_str(price_str.trim()) {
                    Ok(p) if p > Decimal::ZERO => p,
                    _ => {
                        group_issues.push(ProductImportIssue {
                            id: Uuid::new_v4(),
                            import_id,
                            group_id: None,
                            row_number: item.row_number as i32,
                            level: "ERROR".to_string(),
                            code: "INVALID_PRICE".to_string(),
                            message: format!(
                                "Invalid price '{price_str}': must be a positive decimal number"
                            ),
                            suggestion: Some(
                                "Provide numeric price like 2500 or 199.99".to_string(),
                            ),
                            field: Some("price".to_string()),
                            created_at: chrono::Utc::now(),
                        });
                        Decimal::ZERO
                    }
                };

                // Compare at price (optional)
                let compare_at_price = if let Some(cp_str) = item.fields.get("compare_at_price") {
                    if !cp_str.trim().is_empty() {
                        match Decimal::from_str(cp_str.trim()) {
                            Ok(cp) if cp >= price => Some(cp),
                            Ok(cp) => {
                                group_issues.push(ProductImportIssue {
                                    id: Uuid::new_v4(),
                                    import_id,
                                    group_id: None,
                                    row_number: item.row_number as i32,
                                    level: "WARNING".to_string(),
                                    code: "COMPARE_AT_PRICE_LOWER".to_string(),
                                    message: format!(
                                        "compare_at_price ({cp}) is lower than price ({price})"
                                    ),
                                    suggestion: Some("compare_at_price should normally be higher than selling price".to_string()),
                                    field: Some("compare_at_price".to_string()),
                                    created_at: chrono::Utc::now(),
                                });
                                Some(cp)
                            }
                            Err(_) => {
                                group_issues.push(ProductImportIssue {
                                    id: Uuid::new_v4(),
                                    import_id,
                                    group_id: None,
                                    row_number: item.row_number as i32,
                                    level: "ERROR".to_string(),
                                    code: "INVALID_COMPARE_AT_PRICE".to_string(),
                                    message: format!("Invalid compare_at_price '{cp_str}'"),
                                    suggestion: None,
                                    field: Some("compare_at_price".to_string()),
                                    created_at: chrono::Utc::now(),
                                });
                                None
                            }
                        }
                    } else {
                        None
                    }
                } else {
                    None
                };

                // Currency
                let currency = item
                    .fields
                    .get("currency")
                    .cloned()
                    .unwrap_or_else(|| "INR".to_string())
                    .trim()
                    .to_uppercase();

                // Variant Status (decoupled from product status, strictly validated against VariantStatus)
                let var_status_str = item.fields.get("variant_status").map(|s| s.as_str());

                let var_status = match Self::parse_variant_status_field(var_status_str) {
                    Ok(vs) => vs.as_str().to_string(),
                    Err(err_msg) => {
                        group_issues.push(ProductImportIssue {
                            id: Uuid::new_v4(),
                            import_id,
                            group_id: None,
                            row_number: item.row_number as i32,
                            level: "ERROR".to_string(),
                            code: "INVALID_VARIANT_STATUS".to_string(),
                            message: err_msg,
                            suggestion: Some(
                                "Set variant_status to ACTIVE, DISCONTINUED, or HIDDEN".to_string(),
                            ),
                            field: Some("variant_status".to_string()),
                            created_at: chrono::Utc::now(),
                        });
                        "ACTIVE".to_string()
                    }
                };

                // Is Default
                let is_default = item
                    .fields
                    .get("is_default")
                    .map(|s| s.trim().eq_ignore_ascii_case("true") || s.trim() == "1")
                    .unwrap_or(false);

                if is_default {
                    explicit_default_count += 1;
                }

                // Inventory
                let inventory = if let Some(inv_str) = item.fields.get("inventory") {
                    if !inv_str.trim().is_empty() {
                        match inv_str.trim().parse::<i32>() {
                            Ok(qty) if qty >= 0 => Some(qty),
                            _ => {
                                group_issues.push(ProductImportIssue {
                                    id: Uuid::new_v4(),
                                    import_id,
                                    group_id: None,
                                    row_number: item.row_number as i32,
                                    level: "ERROR".to_string(),
                                    code: "INVALID_INVENTORY".to_string(),
                                    message: format!("Invalid inventory quantity '{inv_str}': must be a non-negative integer"),
                                    suggestion: Some("Provide whole number e.g. 50".to_string()),
                                    field: Some("inventory".to_string()),
                                    created_at: chrono::Utc::now(),
                                });
                                None
                            }
                        }
                    } else {
                        None
                    }
                } else {
                    None
                };

                // Variant Images
                let variant_image_urls = item
                    .fields
                    .get("variant_image_urls")
                    .or_else(|| item.fields.get("variant_images"))
                    .map(|s| {
                        s.split('|')
                            .map(|u| u.trim().to_string())
                            .filter(|u| !u.is_empty())
                            .collect()
                    })
                    .unwrap_or_default();

                // Variant Attributes
                let mut variant_attributes = HashMap::new();
                for (key, val) in &item.fields {
                    if let Some(attr_name) = key.strip_prefix("variant.") {
                        if !val.trim().is_empty() {
                            match Self::resolve_attribute(
                                catalog_repo,
                                attr_name,
                                "VARIANT",
                                val,
                                item.row_number,
                                import_id,
                            )
                            .await
                            {
                                Ok((assign_data, warnings)) => {
                                    variant_attributes.insert(attr_name.to_string(), assign_data);
                                    group_issues.extend(warnings);
                                }
                                Err(issue) => {
                                    group_issues.push(issue);
                                }
                            }
                        }
                    }
                }

                validated_variants.push(ValidatedVariant {
                    sku,
                    price,
                    compare_at_price,
                    currency,
                    status: var_status,
                    is_default,
                    inventory,
                    default_inventory,
                    image_urls: variant_image_urls,
                    attributes: variant_attributes,
                    row_number: item.row_number,
                });
            }

            if explicit_default_count > 1 {
                group_issues.push(ProductImportIssue {
                    id: Uuid::new_v4(),
                    import_id,
                    group_id: None,
                    row_number: first_row.row_number as i32,
                    level: "ERROR".to_string(),
                    code: "MULTIPLE_DEFAULT_VARIANTS".to_string(),
                    message: format!(
                        "Product '{slug}' has {explicit_default_count} variants marked as default; only one is allowed"
                    ),
                    suggestion: Some("Mark at most one variant with is_default=true".to_string()),
                    field: Some("is_default".to_string()),
                    created_at: chrono::Utc::now(),
                });
            }

            let has_errors = group_issues.iter().any(|i| i.level == "ERROR");
            if has_errors {
                invalid_groups.push(InvalidGroup {
                    group_index: group_idx,
                    external_ref: external_ref.clone(),
                    slug: slug.clone(),
                    title: title.clone(),
                    row_numbers,
                    issues: group_issues.clone(),
                });
            } else {
                valid_groups.push(ValidatedGroup {
                    group_index: group_idx,
                    external_ref: external_ref.clone(),
                    slug: slug.clone(),
                    title: title.clone(),
                    description: first_row.fields.get("description").cloned(),
                    short_description: first_row
                        .fields
                        .get("short_description")
                        .cloned()
                        .unwrap_or_else(|| title.clone()),
                    status: product_status,
                    hsn_code: first_row.fields.get("hsn_code").cloned(),
                    gst_rate,
                    brand_id: resolved_brand_id,
                    category_id: resolved_category_id,
                    image_action,
                    product_image_urls,
                    product_attributes,
                    variants: validated_variants,
                    row_numbers,
                });
            }

            all_issues.extend(group_issues);
        }

        let total_groups = valid_groups.len() + invalid_groups.len();
        let valid_group_count = valid_groups.len();
        let invalid_group_count = invalid_groups.len();
        let warning_count = all_issues.iter().filter(|i| i.level == "WARNING").count();

        Ok(ValidationResult {
            valid_groups,
            invalid_groups,
            all_issues,
            total_groups,
            valid_group_count,
            invalid_group_count,
            warning_count,
        })
    }

    pub fn parse_variant_status_field(val: Option<&str>) -> Result<VariantStatus, String> {
        match val.map(|s| s.trim()).filter(|s| !s.is_empty()) {
            Some(s) => VariantStatus::parse(s).ok_or_else(|| {
                format!(
                    "Invalid variant status '{s}': allowed values are ACTIVE, DISCONTINUED, HIDDEN"
                )
            }),
            None => Ok(VariantStatus::Active),
        }
    }

    pub fn parse_product_status_field(
        val: Option<&str>,
        default_status: &str,
    ) -> Result<ProductStatus, String> {
        match val.map(|s| s.trim()).filter(|s| !s.is_empty()) {
            Some(s) => ProductStatus::parse(s).ok_or_else(|| {
                format!("Invalid product status '{s}': allowed values are DRAFT, ACTIVE, ARCHIVED")
            }),
            None => Ok(ProductStatus::parse(default_status).unwrap_or(ProductStatus::Draft)),
        }
    }

    pub fn validate_scalar_attribute_value(
        attr_type: &str,
        raw_val: &str,
    ) -> Result<String, String> {
        let trimmed = raw_val.trim();
        match attr_type {
            "INTEGER" => trimmed
                .parse::<i64>()
                .map(|n| n.to_string())
                .map_err(|_| format!("Invalid integer value '{trimmed}'")),
            "DECIMAL" => Decimal::from_str(trimmed)
                .map(|d| d.to_string())
                .map_err(|_| format!("Invalid decimal value '{trimmed}'")),
            "BOOLEAN" => match trimmed.to_lowercase().as_str() {
                "true" | "1" | "yes" => Ok("true".to_string()),
                "false" | "0" | "no" => Ok("false".to_string()),
                _ => Err(format!("Invalid boolean value '{trimmed}'")),
            },
            _ => Ok(trimmed.to_string()),
        }
    }

    #[allow(clippy::result_large_err)]
    pub async fn resolve_attribute(
        catalog_repo: &CatalogRepository,
        attr_key: &str,
        expected_scope: &str,
        raw_val: &str,
        row_number: usize,
        import_id: Uuid,
    ) -> Result<(AttributeAssignmentData, Vec<ProductImportIssue>), ProductImportIssue> {
        let def = catalog_repo
            .find_attribute_definition(attr_key, expected_scope)
            .await
            .map_err(|e| ProductImportIssue {
                id: Uuid::new_v4(),
                import_id,
                group_id: None,
                row_number: row_number as i32,
                level: "ERROR".to_string(),
                code: "ATTRIBUTE_LOOKUP_ERROR".to_string(),
                message: e.to_string(),
                suggestion: None,
                field: Some(format!("{}.{}", expected_scope.to_lowercase(), attr_key)),
                created_at: chrono::Utc::now(),
            })?
            .ok_or_else(|| ProductImportIssue {
                id: Uuid::new_v4(),
                import_id,
                group_id: None,
                row_number: row_number as i32,
                level: "ERROR".to_string(),
                code: "ATTRIBUTE_DEFINITION_NOT_FOUND".to_string(),
                message: format!(
                    "Attribute definition '{attr_key}' with scope {expected_scope} does not exist"
                ),
                suggestion: Some(
                    "Create attribute definition in Admin Console before importing".to_string(),
                ),
                field: Some(format!("{}.{}", expected_scope.to_lowercase(), attr_key)),
                created_at: chrono::Utc::now(),
            })?;

        let mut option_ids = Vec::new();
        let warnings = Vec::new();
        let trimmed_val = raw_val.trim();

        match def.attr_type.as_str() {
            "INTEGER" => {
                if let Err(e) = Self::validate_scalar_attribute_value("INTEGER", trimmed_val) {
                    return Err(ProductImportIssue {
                        id: Uuid::new_v4(),
                        import_id,
                        group_id: None,
                        row_number: row_number as i32,
                        level: "ERROR".to_string(),
                        code: "INVALID_ATTRIBUTE_INTEGER".to_string(),
                        message: format!("{e} for attribute '{}'", def.name),
                        suggestion: Some(
                            "Provide a valid whole integer number like 42".to_string(),
                        ),
                        field: Some(format!("{}.{}", expected_scope.to_lowercase(), attr_key)),
                        created_at: chrono::Utc::now(),
                    });
                }
            }
            "DECIMAL" => {
                if let Err(e) = Self::validate_scalar_attribute_value("DECIMAL", trimmed_val) {
                    return Err(ProductImportIssue {
                        id: Uuid::new_v4(),
                        import_id,
                        group_id: None,
                        row_number: row_number as i32,
                        level: "ERROR".to_string(),
                        code: "INVALID_ATTRIBUTE_DECIMAL".to_string(),
                        message: format!("{e} for attribute '{}'", def.name),
                        suggestion: Some("Provide a valid numeric decimal like 19.99".to_string()),
                        field: Some(format!("{}.{}", expected_scope.to_lowercase(), attr_key)),
                        created_at: chrono::Utc::now(),
                    });
                }
            }
            "BOOLEAN" => match Self::validate_scalar_attribute_value("BOOLEAN", trimmed_val) {
                Ok(canonical_bool) => {
                    return Ok((
                        AttributeAssignmentData {
                            definition_id: def.id,
                            raw_value: canonical_bool,
                            option_ids: vec![],
                        },
                        warnings,
                    ));
                }
                Err(e) => {
                    return Err(ProductImportIssue {
                        id: Uuid::new_v4(),
                        import_id,
                        group_id: None,
                        row_number: row_number as i32,
                        level: "ERROR".to_string(),
                        code: "INVALID_ATTRIBUTE_BOOLEAN".to_string(),
                        message: format!("{e} for attribute '{}'", def.name),
                        suggestion: Some("Provide 'true' or 'false'".to_string()),
                        field: Some(format!("{}.{}", expected_scope.to_lowercase(), attr_key)),
                        created_at: chrono::Utc::now(),
                    });
                }
            },
            "LIST" => {
                let items: Vec<&str> = trimmed_val
                    .split('|')
                    .map(|s| s.trim())
                    .filter(|s| !s.is_empty())
                    .collect();

                if def.has_options {
                    for opt_val in items {
                        match catalog_repo.find_attribute_option(&def.id, opt_val).await {
                            Ok(Some(opt)) => {
                                option_ids.push(opt.id);
                            }
                            Ok(None) => {
                                return Err(ProductImportIssue {
                                    id: Uuid::new_v4(),
                                    import_id,
                                    group_id: None,
                                    row_number: row_number as i32,
                                    level: "ERROR".to_string(),
                                    code: "ATTRIBUTE_OPTION_NOT_FOUND".to_string(),
                                    message: format!(
                                        "Attribute option '{opt_val}' does not exist for attribute '{}'",
                                        def.name
                                    ),
                                    suggestion: Some("Check allowed attribute options in Admin Console".to_string()),
                                    field: Some(format!("{}.{}", expected_scope.to_lowercase(), attr_key)),
                                    created_at: chrono::Utc::now(),
                                });
                            }
                            Err(e) => {
                                return Err(ProductImportIssue {
                                    id: Uuid::new_v4(),
                                    import_id,
                                    group_id: None,
                                    row_number: row_number as i32,
                                    level: "ERROR".to_string(),
                                    code: "OPTION_LOOKUP_ERROR".to_string(),
                                    message: e.to_string(),
                                    suggestion: None,
                                    field: Some(format!(
                                        "{}.{}",
                                        expected_scope.to_lowercase(),
                                        attr_key
                                    )),
                                    created_at: chrono::Utc::now(),
                                });
                            }
                        }
                    }
                }
            }
            _ => {
                // STRING or custom type: only require AttributeOption lookup if definition has predefined options
                if def.has_options {
                    match catalog_repo
                        .find_attribute_option(&def.id, trimmed_val)
                        .await
                    {
                        Ok(Some(opt)) => {
                            option_ids.push(opt.id);
                        }
                        Ok(None) => {
                            return Err(ProductImportIssue {
                                id: Uuid::new_v4(),
                                import_id,
                                group_id: None,
                                row_number: row_number as i32,
                                level: "ERROR".to_string(),
                                code: "ATTRIBUTE_OPTION_NOT_FOUND".to_string(),
                                message: format!(
                                    "Attribute option '{trimmed_val}' does not exist for attribute '{}'",
                                    def.name
                                ),
                                suggestion: Some("Check allowed attribute options in Admin Console".to_string()),
                                field: Some(format!("{}.{}", expected_scope.to_lowercase(), attr_key)),
                                created_at: chrono::Utc::now(),
                            });
                        }
                        Err(e) => {
                            return Err(ProductImportIssue {
                                id: Uuid::new_v4(),
                                import_id,
                                group_id: None,
                                row_number: row_number as i32,
                                level: "ERROR".to_string(),
                                code: "OPTION_LOOKUP_ERROR".to_string(),
                                message: e.to_string(),
                                suggestion: None,
                                field: Some(format!(
                                    "{}.{}",
                                    expected_scope.to_lowercase(),
                                    attr_key
                                )),
                                created_at: chrono::Utc::now(),
                            });
                        }
                    }
                }
                // If has_options is false (free-text string), option_ids stays empty and trimmed_val is used directly
            }
        }

        Ok((
            AttributeAssignmentData {
                definition_id: def.id,
                raw_value: trimmed_val.to_string(),
                option_ids,
            },
            warnings,
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_variant_status_field() {
        assert_eq!(
            ImportValidator::parse_variant_status_field(None).unwrap(),
            VariantStatus::Active
        );
        assert_eq!(
            ImportValidator::parse_variant_status_field(Some("")).unwrap(),
            VariantStatus::Active
        );
        assert_eq!(
            ImportValidator::parse_variant_status_field(Some("active")).unwrap(),
            VariantStatus::Active
        );
        assert_eq!(
            ImportValidator::parse_variant_status_field(Some("DISCONTINUED")).unwrap(),
            VariantStatus::Discontinued
        );
        assert_eq!(
            ImportValidator::parse_variant_status_field(Some("hidden")).unwrap(),
            VariantStatus::Hidden
        );
        // DRAFT is NOT a variant status and must fail
        assert!(ImportValidator::parse_variant_status_field(Some("DRAFT")).is_err());
        assert!(ImportValidator::parse_variant_status_field(Some("INVALID")).is_err());
    }

    #[test]
    fn test_parse_product_status_field() {
        assert_eq!(
            ImportValidator::parse_product_status_field(None, "DRAFT").unwrap(),
            ProductStatus::Draft
        );
        assert_eq!(
            ImportValidator::parse_product_status_field(Some("ACTIVE"), "DRAFT").unwrap(),
            ProductStatus::Active
        );
        assert_eq!(
            ImportValidator::parse_product_status_field(Some("archived"), "DRAFT").unwrap(),
            ProductStatus::Archived
        );
        assert!(ImportValidator::parse_product_status_field(Some("UNKNOWN"), "DRAFT").is_err());
    }

    #[test]
    fn test_validate_scalar_attribute_value() {
        // INTEGER
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("INTEGER", "42").unwrap(),
            "42"
        );
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("INTEGER", " -10 ").unwrap(),
            "-10"
        );
        assert!(ImportValidator::validate_scalar_attribute_value("INTEGER", "42.5").is_err());
        assert!(ImportValidator::validate_scalar_attribute_value("INTEGER", "abc").is_err());

        // DECIMAL
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("DECIMAL", "19.99").unwrap(),
            "19.99"
        );
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("DECIMAL", " 500 ").unwrap(),
            "500"
        );
        assert!(ImportValidator::validate_scalar_attribute_value("DECIMAL", "invalid").is_err());

        // BOOLEAN
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("BOOLEAN", "true").unwrap(),
            "true"
        );
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("BOOLEAN", "1").unwrap(),
            "true"
        );
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("BOOLEAN", "YES").unwrap(),
            "true"
        );
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("BOOLEAN", "false").unwrap(),
            "false"
        );
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("BOOLEAN", "0").unwrap(),
            "false"
        );
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("BOOLEAN", "no").unwrap(),
            "false"
        );
        assert!(ImportValidator::validate_scalar_attribute_value("BOOLEAN", "maybe").is_err());

        // STRING (passes through trimmed)
        assert_eq!(
            ImportValidator::validate_scalar_attribute_value("STRING", " Solid Oak ").unwrap(),
            "Solid Oak"
        );
    }
}
