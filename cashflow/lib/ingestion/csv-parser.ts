
import { parse } from "csv-parse/sync";

export interface CsvParseResult {
  headers: string[];
  records: Record<string, string>[];
  totalRows: number;
}

export function parseFinancialCsv(csvText: string): CsvParseResult {
  if (!csvText || !csvText.trim()) {
    throw new Error("CSV file is empty.");
  }

  try {
    const records = parse(csvText, {
      bom: true,
      columns: (headers: string[]) =>
        headers.map((header) => header.trim()),
      skip_empty_lines: true,
      trim: true,
      skip_records_with_empty_values: false,
    }) as Record<string, string>[];

    if (records.length === 0) {
      throw new Error("CSV contains headers but no data rows.");
    }

   const firstRecord = records[0];

if (!firstRecord) {
  throw new Error("CSV contains no valid data rows.");
}

const headers = Object.keys(firstRecord);

    return {
      headers,
      records,
      totalRows: records.length,
    };
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`CSV parsing failed: ${error.message}`);
    }

    throw new Error("CSV parsing failed due to an unknown error.");
  }
}
