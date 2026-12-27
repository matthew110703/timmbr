use crate::db::models::import::ImageAction;
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RawImportRow {
    pub row_number: usize,
    pub fields: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParsedVariant {
    pub row_number: usize,
    pub sku: String,
    pub price: Decimal,
    pub compare_at_price: Option<Decimal>,
    pub currency: String,
    pub status: String,
    pub is_default: bool,
    pub inventory: Option<i32>,
    pub image_urls: Vec<String>,
    pub attributes: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParsedProductGroup {
    pub group_index: usize,
    pub external_ref: Option<String>,
    pub slug: String,
    pub title: String,
    pub description: Option<String>,
    pub short_description: String,
    pub status: Option<String>,
    pub hsn_code: Option<String>,
    pub gst_rate: Option<Decimal>,
    pub brand: Option<String>,
    pub category: String,
    pub image_action: ImageAction,
    pub product_image_urls: Vec<String>,
    pub product_attributes: HashMap<String, String>,
    pub variants: Vec<ParsedVariant>,
    pub row_numbers: Vec<usize>,
}
