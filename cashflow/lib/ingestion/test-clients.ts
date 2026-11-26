import { parseFinancialCsv } from "./csv-parser.ts";
import { validateClientRows } from "../data/client-validator.ts";

const sampleCsv = `Client ID,Client Name,Monthly Income
acme,Acme Technologies,8500
pixel,Pixel Studio,2500
nova,Nova Digital,1500
,Missing ID,1000
acme,Duplicate Acme,5000`;

const parsed = parseFinancialCsv(sampleCsv);
const result = validateClientRows(parsed.records);

console.log("Total rows:", result.totalRows);
console.log("Valid clients:", result.validRows);
console.log("Invalid rows:", result.invalidRows);

console.log("\nValid clients:");
console.log(result.validClients);

console.log("\nValidation errors:");
console.log(result.errors);