use uuid::Uuid;

pub struct StorageKeys;

impl StorageKeys {
    /// Generates a product media key compatible with timmbr-core MediaService:
    /// `products/<uuid>.<ext>`
    pub fn product_media_key(ext: &str) -> String {
        let clean_ext = ext.trim_start_matches('.').to_lowercase();
        let id = Uuid::new_v4();
        format!("products/{id}.{clean_ext}")
    }

    /// Generates an error report key inside the private import bucket:
    /// `reports/<import_id>-errors.csv`
    pub fn error_report_key(import_id: Uuid) -> String {
        format!("reports/{import_id}-errors.csv")
    }

    /// Generates a template storage key:
    /// `templates/product-import-template.<ext>`
    pub fn template_key(ext: &str) -> String {
        let clean_ext = ext.trim_start_matches('.').to_lowercase();
        format!("templates/product-import-template.{clean_ext}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_product_media_key_format() {
        let key = StorageKeys::product_media_key("jpg");
        assert!(key.starts_with("products/"));
        assert!(key.ends_with(".jpg"));

        let key_dot = StorageKeys::product_media_key(".PNG");
        assert!(key_dot.starts_with("products/"));
        assert!(key_dot.ends_with(".png"));
    }

    #[test]
    fn test_error_report_key() {
        let id = Uuid::new_v4();
        let key = StorageKeys::error_report_key(id);
        assert_eq!(key, format!("reports/{id}-errors.csv"));
    }
}
