
import { parseFinancialCsv } from "./csv-parser.ts";

const sampleCsv = `Date,Description,Amount,Type
2026-11-01,Client payment,15000,income
2026-11-03,"Office rent, November",4000,expense
2026-11-05,Software subscription,500,expense`;

const result = parseFinancialCsv(sampleCsv);

console.log("Headers:", result.headers);
console.log("Total rows:", result.totalRows);
console.log("Parsed records:", result.records);
