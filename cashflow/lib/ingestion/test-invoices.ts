import { parseFinancialCsv } from "./csv-parser.ts";
import { validateInvoiceRows } from "../data/invoice-validator.ts";

const sampleCsv = `Invoice ID,Client ID,Client Name,Amount,Due Date,Expected Payment Date,Status
inv-001,acme,Acme Technologies,8500,2026-09-30,2026-11-15,overdue
inv-002,pixel,Pixel Studio,2500,2026-11-29,2026-11-29,pending
inv-003,nova,Nova Digital,1500,2026-12-14,2026-12-14,pending
inv-004,acme,Acme Technologies,abc,2026-11-01,2026-11-10,paid
inv-005,pixel,Pixel Studio,3000,INVALID_DATE,2026-11-20,unknown`;

const parsed = parseFinancialCsv(sampleCsv);
const result = validateInvoiceRows(parsed.records);

console.log("Total rows:", result.totalRows);
console.log("Valid invoices:", result.validRows);
console.log("Invalid rows:", result.invalidRows);

console.log("\nValid invoices:");
console.log(result.validInvoices);

console.log("\nValidation errors:");
console.log(result.errors);