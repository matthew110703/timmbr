use chrono::{DateTime, Utc};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum VariantStatus {
    #[serde(rename = "ACTIVE")]
    Active,
    #[serde(rename = "DISCONTINUED")]
    Discontinued,
    #[serde(rename = "HIDDEN")]
    Hidden,
}

impl VariantStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "ACTIVE",
            Self::Discontinued => "DISCONTINUED",
            Self::Hidden => "HIDDEN",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s.trim().to_uppercase().as_str() {
            "ACTIVE" => Some(Self::Active),
            "DISCONTINUED" => Some(Self::Discontinued),
            "HIDDEN" => Some(Self::Hidden),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ProductStatus {
    #[serde(rename = "ACTIVE")]
    Active,
    #[serde(rename = "DRAFT")]
    Draft,
    #[serde(rename = "ARCHIVED")]
    Archived,
}

impl ProductStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "ACTIVE",
            Self::Draft => "DRAFT",
            Self::Archived => "ARCHIVED",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s.trim().to_uppercase().as_str() {
            "ACTIVE" => Some(Self::Active),
            "DRAFT" => Some(Self::Draft),
            "ARCHIVED" => Some(Self::Archived),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct CategoryDb {
    pub id: String,
    pub name: String,
    pub slug: String,
    pub status: String,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct BrandDb {
    pub id: String,
    pub name: String,
    pub slug: String,
    pub status: String,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct AttributeDefinitionDb {
    pub id: String,
    pub name: String,
    #[sqlx(rename = "type")]
    pub attr_type: String,
    pub unit: Option<String>,
    pub scope: String,
    pub key: Option<String>,
    #[sqlx(default)]
    pub has_options: bool,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct AttributeOptionDb {
    pub id: String,
    pub code: i32,
    #[sqlx(rename = "definitionId")]
    pub definition_id: String,
    pub label: String,
    pub slug: String,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProductDb {
    pub id: String,
    pub title: String,
    pub slug: String,
    pub description: Option<String>,
    #[sqlx(rename = "shortDescription")]
    pub short_description: String,
    pub status: String,
    #[sqlx(rename = "hsnCode")]
    pub hsn_code: Option<String>,
    #[sqlx(rename = "gstRate")]
    pub gst_rate: Decimal,
    #[sqlx(rename = "brandId")]
    pub brand_id: Option<String>,
    #[sqlx(rename = "categoryId")]
    pub category_id: String,
    #[sqlx(rename = "createdAt")]
    pub created_at: DateTime<Utc>,
    #[sqlx(rename = "updatedAt")]
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct ProductVariantDb {
    pub id: String,
    #[sqlx(rename = "productId")]
    pub product_id: String,
    pub sku: String,
    pub price: Decimal,
    #[sqlx(rename = "isDefault")]
    pub is_default: bool,
    pub status: String,
    pub currency: String,
    #[sqlx(rename = "compareAtPrice")]
    pub compare_at_price: Option<Decimal>,
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct InventoryDb {
    pub id: String,
    #[sqlx(rename = "variantId")]
    pub variant_id: String,
    pub quantity: i32,
    #[sqlx(rename = "reservedQuantity")]
    pub reserved_quantity: i32,
}
