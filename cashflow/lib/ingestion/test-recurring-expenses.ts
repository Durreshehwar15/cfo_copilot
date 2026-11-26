import { parseFinancialCsv } from "./csv-parser.ts";
import { validateRecurringExpenseRows } from "../data/recurring-expense-validator.ts";

const sampleCsv = `ID,Name,Monthly Amount,Next Due Date,Active
office,Office expenses,3200,2026-12-01,true
adobe,Adobe subscription,65,2026-12-05,true
figma,Figma subscription,45,2026-12-10,true
cloud,Cloud hosting,180,2026-12-15,false
bad,Invalid expense,abc,INVALID_DATE,yes`;

const parsed = parseFinancialCsv(sampleCsv);
const result = validateRecurringExpenseRows(parsed.records);

console.log("Total rows:", result.totalRows);
console.log("Valid expenses:", result.validRows);
console.log("Invalid rows:", result.invalidRows);

console.log("\nValid expenses:");
console.log(result.validExpenses);

console.log("\nValidation errors:");
console.log(result.errors);