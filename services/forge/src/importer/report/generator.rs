use crate::db::models::import::ProductImportIssue;
use crate::error::{ForgeError, ForgeResult};

pub struct ErrorReportGenerator;

impl ErrorReportGenerator {
    pub fn generate_csv(
        issues: &[ProductImportIssue],
        slug_by_group: &std::collections::HashMap<uuid::Uuid, String>,
        ref_by_group: &std::collections::HashMap<uuid::Uuid, Option<String>>,
    ) -> ForgeResult<Vec<u8>> {
        let headers = vec![
            "row_number",
            "product_slug",
            "external_ref",
            "field",
            "level",
            "error_code",
            "error_message",
            "suggested_correction",
        ];

        let mut wtr = csv::WriterBuilder::new().from_writer(vec![]);
        wtr.write_record(&headers).map_err(ForgeError::Csv)?;

        for issue in issues {
            let slug = issue
                .group_id
                .and_then(|gid| slug_by_group.get(&gid).cloned())
                .unwrap_or_default();

            let ext_ref = issue
                .group_id
                .and_then(|gid| ref_by_group.get(&gid).cloned().flatten())
                .unwrap_or_default();

            let row_num = issue.row_number.to_string();
            let suggestion = issue.suggestion.as_deref().unwrap_or("");
            let field = issue.field.as_deref().unwrap_or("");

            wtr.write_record([
                &row_num,
                &slug,
                &ext_ref,
                field,
                &issue.level,
                &issue.code,
                &issue.message,
                suggestion,
            ])
            .map_err(ForgeError::Csv)?;
        }

        let bytes = wtr
            .into_inner()
            .map_err(|e| ForgeError::Internal(e.to_string()))?;
        Ok(bytes)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;
    use uuid::Uuid;

    #[test]
    fn test_generate_csv_headers_and_row_alignment() {
        let gid = Uuid::new_v4();
        let import_id = Uuid::new_v4();

        let mut slug_by_group = HashMap::new();
        slug_by_group.insert(gid, "teak-chair".to_string());

        let mut ref_by_group = HashMap::new();
        ref_by_group.insert(gid, Some("EXT-CHAIR-01".to_string()));

        let issues = vec![
            ProductImportIssue {
                id: Uuid::new_v4(),
                import_id,
                group_id: Some(gid),
                row_number: 3,
                level: "ERROR".to_string(),
                code: "INVALID_PRICE".to_string(),
                message: "Price must be positive".to_string(),
                suggestion: Some("Provide a price greater than 0".to_string()),
                field: Some("price".to_string()),
                created_at: chrono::Utc::now(),
            },
            ProductImportIssue {
                id: Uuid::new_v4(),
                import_id,
                group_id: None,
                row_number: 1,
                level: "WARNING".to_string(),
                code: "MISSING_IMAGE".to_string(),
                message: "No product image provided".to_string(),
                suggestion: None,
                field: None,
                created_at: chrono::Utc::now(),
            },
        ];

        let csv_bytes = ErrorReportGenerator::generate_csv(&issues, &slug_by_group, &ref_by_group)
            .expect("CSV generation failed");

        let csv_str = String::from_utf8(csv_bytes).expect("Invalid UTF-8");
        let lines: Vec<&str> = csv_str.trim().lines().collect();
        assert_eq!(lines.len(), 3);

        assert_eq!(
            lines[0],
            "row_number,product_slug,external_ref,field,level,error_code,error_message,suggested_correction"
        );
        assert_eq!(
            lines[1],
            "3,teak-chair,EXT-CHAIR-01,price,ERROR,INVALID_PRICE,Price must be positive,Provide a price greater than 0"
        );
        assert_eq!(
            lines[2],
            "1,,,,WARNING,MISSING_IMAGE,No product image provided,"
        );
    }
}
