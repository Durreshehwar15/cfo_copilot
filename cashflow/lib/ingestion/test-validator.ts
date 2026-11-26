
import { parseFinancialCsv } from "./csv-parser.ts";
import { validateTransactionRows } from "../data/data-validator.ts";

const sampleCsv = `Date,Description,Amount,Type,Category
2026-11-01,Client payment,15000,income,Revenue
2026-11-03,"Office rent, November",4000,expense,Operations
2026-11-05,Software subscription,500,expense,Software
INVALID_DATE,Incorrect transaction,abc,unknown,Other`;

const parsed = parseFinancialCsv(sampleCsv);
const result = validateTransactionRows(parsed.records);

console.log("Total rows:", result.totalRows);
console.log("Valid rows:", result.validRows);
console.log("Invalid rows:", result.invalidRows);

console.log("\nValid transactions:");
console.log(result.validTransactions);

console.log("\nValidation errors:");
console.log(result.errors);
