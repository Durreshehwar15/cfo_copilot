import { parseFinancialCsv } from "./csv-parser.ts";
import { validateTransactionRows } from "../data/data-validator.ts";
import { normalizeTransactions } from "../data/data-normalizer.ts";

const sampleCsv = `Date,Description,Amount,Type,Category
2026-11-01,Client payment,15000,income,Revenue
2026-11-03,"Office rent, November",4000,expense,Operations
2026-11-05,Software subscription,500,expense,Software`;

const parsed = parseFinancialCsv(sampleCsv);

const validation = validateTransactionRows(parsed.records);

const financialData = normalizeTransactions(
  validation.validTransactions,
  10000
);

console.log("Opening cash:", financialData.openingCash);
console.log("Transactions:", financialData.transactions.length);
console.log("Clients:", financialData.clients.length);
console.log("Invoices:", financialData.invoices.length);
console.log("Recurring expenses:", financialData.recurringExpenses.length);

console.log("\nNormalized financial data:");
console.log(financialData);