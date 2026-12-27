use crate::error::{ForgeError, ForgeResult};
use rust_xlsxwriter::{Color, Format, FormatBorder, Workbook};

pub struct TemplateGenerator;

impl TemplateGenerator {
    /// Generates CSV template with headers, descriptions, and multi-variant sample rows
    pub fn generate_csv_template() -> ForgeResult<Vec<u8>> {
        let headers = vec![
            "slug",
            "title",
            "description",
            "short_description",
            "status",
            "category",
            "brand",
            "hsn_code",
            "gst_rate",
            "sku",
            "price",
            "compare_at_price",
            "currency",
            "variant_status",
            "is_default",
            "inventory",
            "image_action",
            "product_image_urls",
            "variant_image_urls",
            "product.material",
            "variant.color",
            "external_ref",
        ];

        let mut wtr = csv::WriterBuilder::new().from_writer(vec![]);
        wtr.write_record(&headers).map_err(ForgeError::Csv)?;

        // Sample product 1: Wooden Dining Chair (2 variants)
        wtr.write_record([
            "wooden-dining-chair",
            "Artisan Wooden Dining Chair",
            "Handcrafted solid teak dining chair with ergonomic backrest.",
            "Solid teak dining chair",
            "ACTIVE",
            "dining-chairs",
            "timmbr-originals",
            "94036000",
            "18",
            "WDC-NAT-01",
            "4500.00",
            "5200.00",
            "INR",
            "ACTIVE",
            "true",
            "30",
            "KEEP",
            "https://images.unsplash.com/photo-1503602642458-232111445657|https://images.unsplash.com/photo-1580481077111-2092cb25026c",
            "https://images.unsplash.com/photo-1503602642458-232111445657",
            "Teak",
            "Natural",
            "EXT-CHAIR-001",
        ])
        .map_err(ForgeError::Csv)?;

        wtr.write_record([
            "wooden-dining-chair",
            "Artisan Wooden Dining Chair",
            "Handcrafted solid teak dining chair with ergonomic backrest.",
            "Solid teak dining chair",
            "ACTIVE",
            "dining-chairs",
            "timmbr-originals",
            "94036000",
            "18",
            "WDC-WAL-01",
            "4800.00",
            "5500.00",
            "INR",
            "ACTIVE",
            "false",
            "20",
            "KEEP",
            "https://images.unsplash.com/photo-1503602642458-232111445657|https://images.unsplash.com/photo-1580481077111-2092cb25026c",
            "https://images.unsplash.com/photo-1580481077111-2092cb25026c",
            "Teak",
            "Walnut",
            "EXT-CHAIR-001",
        ])
        .map_err(ForgeError::Csv)?;

        // Sample product 2: Minimalist Desk (single default variant)
        wtr.write_record([
            "minimalist-oak-desk",
            "Minimalist Oak Study Desk",
            "Streamlined workstation designed for home offices with wire management.",
            "Minimalist oak study desk",
            "DRAFT",
            "tables-desks",
            "timmbr-originals",
            "94033000",
            "18",
            "MOD-OAK-STD",
            "12500.00",
            "14000.00",
            "INR",
            "ACTIVE",
            "true",
            "15",
            "KEEP",
            "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd",
            "",
            "Oak",
            "",
            "EXT-DESK-002",
        ])
        .map_err(ForgeError::Csv)?;

        let bytes = wtr
            .into_inner()
            .map_err(|e| ForgeError::Internal(e.to_string()))?;
        Ok(bytes)
    }

    /// Generates styled XLSX template with instructions sheet and sample data sheet
    pub fn generate_xlsx_template() -> ForgeResult<Vec<u8>> {
        let mut workbook = Workbook::new();

        // 1. Instructions Sheet
        let sheet_instructions = workbook.add_worksheet();
        sheet_instructions
            .set_name("Instructions")
            .map_err(|e| ForgeError::Excel(e.to_string()))?;

        let title_format = Format::new()
            .set_bold()
            .set_font_size(14)
            .set_font_color(Color::RGB(0x001B2A4A));
        let header_format = Format::new()
            .set_bold()
            .set_background_color(Color::RGB(0x00EEF2F6));
        let normal_format = Format::new().set_font_size(10);

        sheet_instructions
            .write_string_with_format(0, 0, "Timmbr Product Import Instructions", &title_format)
            .map_err(|e| ForgeError::Excel(e.to_string()))?;
        sheet_instructions
            .write_string_with_format(2, 0, "Field", &header_format)
            .map_err(|e| ForgeError::Excel(e.to_string()))?;
        sheet_instructions
            .write_string_with_format(2, 1, "Requirement", &header_format)
            .map_err(|e| ForgeError::Excel(e.to_string()))?;
        sheet_instructions
            .write_string_with_format(2, 2, "Description & Rules", &header_format)
            .map_err(|e| ForgeError::Excel(e.to_string()))?;

        let instructions_data = [
            ("slug", "Required", "Unique kebab-case product identifier (e.g. 'wooden-chair'). Matches existing products on update."),
            ("title", "Required", "Product title shown on storefront. Must be consistent across variants of the same product."),
            ("short_description", "Required", "Short summary shown in search results and cards."),
            ("description", "Optional", "Detailed markdown or text description."),
            ("category", "Required", "Existing active Category slug or name (e.g. 'dining-chairs')."),
            ("brand", "Optional", "Existing active Brand slug or name (e.g. 'timmbr-originals')."),
            ("sku", "Required", "Globally unique SKU for each variant (e.g. 'WC-BLK-01')."),
            ("price", "Required", "Positive selling price in currency units (e.g. 2500.00)."),
            ("compare_at_price", "Optional", "Original / strikethrough price for discount display."),
            ("currency", "Optional", "Currency code (default: 'INR')."),
            ("status", "Optional", "Product status: DRAFT, ACTIVE, ARCHIVED (default: DRAFT)."),
            ("variant_status", "Optional", "Variant status: ACTIVE, DISCONTINUED, HIDDEN (default: ACTIVE)."),
            ("is_default", "Optional", "Set 'true' for default variant. Only one allowed per product."),
            ("inventory", "Optional", "Physical stock count. Default initial stock: 25."),
            ("image_action", "Optional", "KEEP (default), REPLACE, or APPEND."),
            ("product_image_urls", "Optional", "Pipe-separated external image URLs (|)."),
            ("variant_image_urls", "Optional", "Pipe-separated image URLs specific to this variant (|)."),
            ("product.<key>", "Optional", "Product-level attribute (e.g. product.material). Must match existing definition."),
            ("variant.<key>", "Optional", "Variant-level attribute (e.g. variant.color). Must match existing definition."),
            ("external_ref", "Optional", "External source product ID for mapping and idempotency."),
        ];

        for (i, (fld, req, desc)) in instructions_data.iter().enumerate() {
            let row = (i + 3) as u32;
            sheet_instructions
                .write_string_with_format(row, 0, *fld, &normal_format)
                .map_err(|e| ForgeError::Excel(e.to_string()))?;
            sheet_instructions
                .write_string_with_format(row, 1, *req, &normal_format)
                .map_err(|e| ForgeError::Excel(e.to_string()))?;
            sheet_instructions
                .write_string_with_format(row, 2, *desc, &normal_format)
                .map_err(|e| ForgeError::Excel(e.to_string()))?;
        }

        // 2. Products Sample Sheet
        let sheet_products = workbook.add_worksheet();
        sheet_products
            .set_name("Products")
            .map_err(|e| ForgeError::Excel(e.to_string()))?;

        let headers = [
            "slug",
            "title",
            "description",
            "short_description",
            "status",
            "category",
            "brand",
            "hsn_code",
            "gst_rate",
            "sku",
            "price",
            "compare_at_price",
            "currency",
            "variant_status",
            "is_default",
            "inventory",
            "image_action",
            "product_image_urls",
            "variant_image_urls",
            "product.material",
            "variant.color",
            "external_ref",
        ];

        for (col, header) in headers.iter().enumerate() {
            sheet_products
                .write_string_with_format(0, col as u16, *header, &header_format)
                .map_err(|e| ForgeError::Excel(e.to_string()))?;
        }

        let sample_rows = [
            vec![
                "wooden-dining-chair",
                "Artisan Wooden Dining Chair",
                "Handcrafted solid teak dining chair.",
                "Solid teak dining chair",
                "ACTIVE",
                "dining-chairs",
                "timmbr-originals",
                "94036000",
                "18",
                "WDC-NAT-01",
                "4500",
                "5200",
                "INR",
                "ACTIVE",
                "true",
                "30",
                "KEEP",
                "https://images.unsplash.com/photo-1503602642458-232111445657",
                "https://images.unsplash.com/photo-1503602642458-232111445657",
                "Teak",
                "Natural",
                "EXT-CHAIR-001",
            ],
            vec![
                "wooden-dining-chair",
                "Artisan Wooden Dining Chair",
                "Handcrafted solid teak dining chair.",
                "Solid teak dining chair",
                "ACTIVE",
                "dining-chairs",
                "timmbr-originals",
                "94036000",
                "18",
                "WDC-WAL-01",
                "4800",
                "5500",
                "INR",
                "ACTIVE",
                "false",
                "20",
                "KEEP",
                "https://images.unsplash.com/photo-1503602642458-232111445657",
                "https://images.unsplash.com/photo-1580481077111-2092cb25026c",
                "Teak",
                "Walnut",
                "EXT-CHAIR-001",
            ],
        ];

        for (r_idx, row) in sample_rows.iter().enumerate() {
            for (c_idx, val) in row.iter().enumerate() {
                sheet_products
                    .write_string_with_format(
                        (r_idx + 1) as u32,
                        c_idx as u16,
                        *val,
                        &normal_format,
                    )
                    .map_err(|e| ForgeError::Excel(e.to_string()))?;
            }
        }

        let buf = workbook
            .save_to_buffer()
            .map_err(|e| ForgeError::Excel(e.to_string()))?;
        Ok(buf)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::importer::parser::{CsvParser, XlsxParser};
    use calamine::Reader;

    #[test]
    fn test_csv_template_generation_and_parsing() {
        let csv_bytes = TemplateGenerator::generate_csv_template().unwrap();
        assert!(!csv_bytes.is_empty());

        let rows = CsvParser::parse(&csv_bytes).unwrap();
        assert_eq!(rows.len(), 3);
        assert_eq!(rows[0].fields.get("slug").unwrap(), "wooden-dining-chair");
        assert_eq!(rows[0].fields.get("sku").unwrap(), "WDC-NAT-01");
        assert_eq!(rows[1].fields.get("sku").unwrap(), "WDC-WAL-01");
        assert_eq!(rows[2].fields.get("slug").unwrap(), "minimalist-oak-desk");
    }

    #[test]
    fn test_xlsx_template_generation_and_parsing() {
        let xlsx_bytes = TemplateGenerator::generate_xlsx_template().unwrap();
        assert!(!xlsx_bytes.is_empty());

        // Test that the generated bytes open cleanly in calamine
        let cursor = std::io::Cursor::new(xlsx_bytes);
        let wb: calamine::Xlsx<_> = calamine::open_workbook_from_rs(cursor).unwrap();
        let sheets = wb.sheet_names();
        assert!(sheets.contains(&"Instructions".to_string()));
        assert!(sheets.contains(&"Products".to_string()));
    }
}
