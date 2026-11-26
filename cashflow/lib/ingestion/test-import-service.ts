
import { importFinancialCsvs } from "./import-financial-csvs.ts";

const result = importFinancialCsvs({
  openingCash: 10000,

  transactionsCsv: `Date,Description,Amount,Type,Category
2026-11-01,Client payment,15000,income,Revenue
2026-11-03,Office rent,4000,expense,Operations`,

  clientsCsv: `Client ID,Client Name,Monthly Income
acme,Acme Technologies,8500
pixel,Pixel Studio,2500`,

  invoicesCsv: `Invoice ID,Client ID,Client Name,Amount,Due Date,Expected Payment Date,Status
inv-001,acme,Acme Technologies,8500,2026-09-30,2026-11-15,overdue`,

  recurringExpensesCsv: `ID,Name,Monthly Amount,Next Due Date,Active
office,Office expenses,3200,2026-12-01,true`,
});

console.log("IMPORT SUMMARY");
console.log(result.summary);

console.log("\nVALIDATION");
console.log(JSON.stringify(result.validation, null, 2));

console.log("\nFINANCIAL DATA");
console.log(JSON.stringify(result.data, null, 2));
