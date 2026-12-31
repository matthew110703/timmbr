use crate::error::{ForgeError, ForgeResult};
use crate::importer::types::RawImportRow;
use csv::ReaderBuilder;
use std::collections::HashMap;

pub struct CsvParser;

impl CsvParser {
    pub fn parse(bytes: &[u8]) -> ForgeResult<Vec<RawImportRow>> {
        // Strip UTF-8 BOM (common in Excel-exported UTF-8 CSVs) so the first column header
        // is not corrupted into `\u{feff}slug` (AUD-004).
        let clean_bytes = bytes.strip_prefix(&[0xEF, 0xBB, 0xBF]).unwrap_or(bytes);

        let mut reader = ReaderBuilder::new()
            .trim(csv::Trim::All)
            .flexible(true)
            .from_reader(clean_bytes);

        let headers = reader
            .headers()
            .map_err(ForgeError::Csv)?
            .iter()
            .map(|h| h.trim().trim_start_matches('\u{feff}').to_lowercase())
            .collect::<Vec<String>>();

        let mut rows = Vec::new();
        for (idx, record) in reader.records().enumerate() {
            let record = record.map_err(ForgeError::Csv)?;
            let mut fields = HashMap::new();

            for (col_idx, val) in record.iter().enumerate() {
                if let Some(header) = headers.get(col_idx) {
                    if !header.is_empty() {
                        fields.insert(header.clone(), val.trim().to_string());
                    }
                }
            }

            rows.push(RawImportRow {
                row_number: idx + 2, // 1-based, header is row 1
                fields,
            });
        }

        Ok(rows)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_csv_parser_basic() {
        let csv_data = b"slug,title,sku,price\nwooden-chair,Wooden Chair,WC-01,2500\nwooden-chair,Wooden Chair,WC-02,2600\n";
        let rows = CsvParser::parse(csv_data).unwrap();
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0].row_number, 2);
        assert_eq!(rows[0].fields.get("slug").unwrap(), "wooden-chair");
        assert_eq!(rows[0].fields.get("sku").unwrap(), "WC-01");
        assert_eq!(rows[1].fields.get("sku").unwrap(), "WC-02");
    }

    #[test]
    fn test_csv_parser_strips_utf8_bom() {
        let mut csv_data = vec![0xEF, 0xBB, 0xBF];
        csv_data.extend_from_slice(b"Slug,Title,Price\n  oak-table , Oak Table , 14999 \n");
        let rows = CsvParser::parse(&csv_data).unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].fields.get("slug").unwrap(), "oak-table");
        assert_eq!(rows[0].fields.get("title").unwrap(), "Oak Table");
        assert_eq!(rows[0].fields.get("price").unwrap(), "14999");
    }

    #[test]
    fn test_csv_parser_handles_quoted_commas_and_newlines() {
        let csv_data = b"slug,title,description\nteak-sofa,\"Teak, 3-Seater\",\"Line 1\nLine 2\"\n";
        let rows = CsvParser::parse(csv_data).unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].fields.get("title").unwrap(), "Teak, 3-Seater");
        assert_eq!(rows[0].fields.get("description").unwrap(), "Line 1\nLine 2");
    }

    #[test]
    fn test_csv_parser_handles_header_only_and_ragged_rows() {
        let header_only = b"slug,title,price\n";
        assert!(CsvParser::parse(header_only).unwrap().is_empty());

        let ragged = b"slug,title,price\nshort-row,Only Two\nlong-row,Title,100,extra-ignored\n";
        let rows = CsvParser::parse(ragged).unwrap();
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0].fields.get("price"), None);
        assert_eq!(rows[1].fields.get("price").unwrap(), "100");
    }
}
