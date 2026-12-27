use crate::error::{ForgeError, ForgeResult};
use crate::importer::types::RawImportRow;
use csv::ReaderBuilder;
use std::collections::HashMap;

pub struct CsvParser;

impl CsvParser {
    pub fn parse(bytes: &[u8]) -> ForgeResult<Vec<RawImportRow>> {
        let mut reader = ReaderBuilder::new()
            .trim(csv::Trim::All)
            .flexible(true)
            .from_reader(bytes);

        let headers = reader
            .headers()
            .map_err(ForgeError::Csv)?
            .iter()
            .map(|h| h.trim().to_lowercase())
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
}
