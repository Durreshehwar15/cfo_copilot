
import type { FinancialData } from "../finance-types.ts";

import { parseFinancialCsv } from "./csv-parser.ts";
import { validateTransactionRows } from "../data/data-validator.ts";
import { validateClientRows } from "../data/client-validator.ts";
import { validateInvoiceRows } from "../data/invoice-validator.ts";
import { validateRecurringExpenseRows } from "../data/recurring-expense-validator.ts";
import { buildFinancialData } from "../data/financial-data-builder.ts";

export interface FinancialCsvFiles {
  openingCash: number;
  transactionsCsv?: string;
  clientsCsv?: string;
  invoicesCsv?: string;
  recurringExpensesCsv?: string;
}

export function importFinancialCsvs(input: FinancialCsvFiles) {
  if (!Number.isFinite(input.openingCash) || input.openingCash < 0) {
    throw new Error("Opening cash must be a valid non-negative number.");
  }

  const transactionRows = input.transactionsCsv
    ? parseFinancialCsv(input.transactionsCsv).records
    : [];

  const clientRows = input.clientsCsv
    ? parseFinancialCsv(input.clientsCsv).records
    : [];

  const invoiceRows = input.invoicesCsv
    ? parseFinancialCsv(input.invoicesCsv).records
    : [];

  const recurringExpenseRows = input.recurringExpensesCsv
    ? parseFinancialCsv(input.recurringExpensesCsv).records
    : [];

  const transactions = validateTransactionRows(transactionRows);
  const clients = validateClientRows(clientRows);
  const invoices = validateInvoiceRows(invoiceRows);
  const recurringExpenses =
    validateRecurringExpenseRows(recurringExpenseRows);

  const built = buildFinancialData({
    openingCash: input.openingCash,
    transactions: transactions.validTransactions,
    clients: clients.validClients,
    invoices: invoices.validInvoices,
    recurringExpenses: recurringExpenses.validExpenses,
  });

  return {
    data: built.data,

    summary: {
      transactions: transactions.validRows,
      clients: clients.validClients.length,
      invoices: invoices.validInvoices.length,
      recurringExpenses: recurringExpenses.validExpenses.length,
      openingCash: built.data.openingCash,
    },

    validation: {
      transactions: transactions.errors,
      clients: clients.errors,
      invoices: invoices.errors,
      recurringExpenses: recurringExpenses.errors,
      crossFile: built.errors,
    },
  };
}
