use crate::error::{ForgeError, ForgeResult};
use crate::importer::types::RawImportRow;
use calamine::{open_workbook_from_rs, Data, Reader, Xlsx};
use std::collections::HashMap;
use std::io::Cursor;

pub struct XlsxParser;

impl XlsxParser {
    pub fn parse(bytes: &[u8]) -> ForgeResult<Vec<RawImportRow>> {
        let cursor = Cursor::new(bytes);
        let mut workbook: Xlsx<_> = open_workbook_from_rs(cursor)
            .map_err(|e| ForgeError::Excel(format!("Failed to open XLSX workbook: {e}")))?;

        let sheet_names = workbook.sheet_names();
        let first_sheet = sheet_names
            .first()
            .ok_or_else(|| ForgeError::Excel("No sheets found in workbook".to_string()))?
            .clone();

        let range = workbook.worksheet_range(&first_sheet).map_err(|e| {
            ForgeError::Excel(format!("Failed to read worksheet '{first_sheet}': {e}"))
        })?;

        let mut rows_iter = range.rows();
        let header_row = rows_iter
            .next()
            .ok_or_else(|| ForgeError::Excel("Worksheet is empty".to_string()))?;

        let headers = header_row
            .iter()
            .map(|cell| match cell {
                Data::String(s) => s.trim().to_lowercase(),
                other => other.to_string().trim().to_lowercase(),
            })
            .collect::<Vec<String>>();

        let mut rows = Vec::new();
        for (idx, row) in rows_iter.enumerate() {
            let mut fields = HashMap::new();
            let mut has_non_empty_val = false;

            for (col_idx, cell) in row.iter().enumerate() {
                if let Some(header) = headers.get(col_idx) {
                    if !header.is_empty() {
                        let val_str = match cell {
                            Data::Empty => "".to_string(),
                            Data::String(s) => s.trim().to_string(),
                            Data::Float(f) => {
                                if f.fract() == 0.0 {
                                    format!("{}", *f as i64)
                                } else {
                                    format!("{f}")
                                }
                            }
                            Data::Int(i) => format!("{i}"),
                            Data::Bool(b) => format!("{b}"),
                            other => other.to_string().trim().to_string(),
                        };

                        if !val_str.is_empty() {
                            has_non_empty_val = true;
                        }
                        fields.insert(header.clone(), val_str);
                    }
                }
            }

            // Skip completely empty rows
            if has_non_empty_val {
                rows.push(RawImportRow {
                    row_number: idx + 2, // 1-based, row 1 is header
                    fields,
                });
            }
        }

        Ok(rows)
    }
}
