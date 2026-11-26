import { parseFinancialCsv } from "./csv-parser.ts";

import { validateTransactionRows } from "../data/data-validator.ts";
import { validateClientRows } from "../data/client-validator.ts";
import { validateInvoiceRows } from "../data/invoice-validator.ts";
import { validateRecurringExpenseRows } from "../data/recurring-expense-validator.ts";

import { buildFinancialData } from "../data/financial-data-builder.ts";

const transactionCsv = `Date,Description,Amount,Type,Category
2026-11-01,Client payment,15000,income,Revenue
2026-11-03,Office rent,4000,expense,Operations`;

const clientCsv = `Client ID,Client Name,Monthly Income
acme,Acme Technologies,8500
pixel,Pixel Studio,2500`;

const invoiceCsv = `Invoice ID,Client ID,Client Name,Amount,Due Date,Expected Payment Date,Status
inv-001,acme,Acme Technologies,8500,2026-09-30,2026-11-15,overdue
inv-002,pixel,Pixel Studio,2500,2026-11-29,2026-11-29,pending
inv-003,unknown,Unknown Company,1000,2026-11-20,2026-11-25,pending`;

const recurringExpenseCsv = `ID,Name,Monthly Amount,Next Due Date,Active
office,Office expenses,3200,2026-12-01,true
adobe,Adobe subscription,65,2026-12-05,true
figma,Figma subscription,45,2026-12-10,true`;

const transactions = validateTransactionRows(
  parseFinancialCsv(transactionCsv).records
);

const clients = validateClientRows(
  parseFinancialCsv(clientCsv).records
);

const invoices = validateInvoiceRows(
  parseFinancialCsv(invoiceCsv).records
);

const recurringExpenses = validateRecurringExpenseRows(
  parseFinancialCsv(recurringExpenseCsv).records
);

const result = buildFinancialData({
  openingCash: 10000,
  transactions: transactions.validTransactions,
  clients: clients.validClients,
  invoices: invoices.validInvoices,
  recurringExpenses: recurringExpenses.validExpenses,
});

console.log("\n========== CSV IMPORT SUMMARY ==========");

console.log("Transactions:", result.data.transactions.length);
console.log("Clients:", result.data.clients.length);
console.log("Invoices:", result.data.invoices.length);
console.log("Recurring expenses:", result.data.recurringExpenses.length);
console.log("Opening cash:", result.data.openingCash);

console.log("\n========== CROSS-FILE ERRORS ==========");
console.log(result.errors);

console.log("\n========== FINAL FINANCIAL DATA ==========");
console.log(JSON.stringify(result.data, null, 2));