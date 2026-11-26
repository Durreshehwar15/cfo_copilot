import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { loadActionFinancialData } from "../lib/data/load-action-financial-data.ts";

export default defineAction({
  description:
    "Identify financial risks including overdue invoices, client concentration, and insufficient cash reserves. Use actual financial records. Select demo or real company data explicitly.",

  schema: z.object({
    mode: z.enum(["demo", "real"]).default("demo")
      .describe("Use demo sample data or real imported company data"),
  }),

  http: { method: "POST" },

  run: async ({ mode }) => {
    try {
      const loaded = await loadActionFinancialData(mode);
      const data = loaded.data;

      const risks: Array<{
        severity: "high" | "medium" | "low";
        type: string;
        title: string;
        description: string;
        recommendation: string;
      }> = [];

      const overdueInvoices = data.invoices.filter(
        (invoice) => invoice.status === "overdue"
      );

      for (const invoice of overdueInvoices) {
        risks.push({
          severity: "high",
          type: "overdue_invoice",
          title: `Overdue invoice: ${invoice.clientName}`,
          description: `${invoice.clientName} owes $${invoice.amount.toLocaleString()} for an overdue invoice.`,
          recommendation:
            "Review the invoice and prepare a payment reminder for approval.",
        });
      }

      const totalClientIncome = data.clients.reduce(
        (sum, client) => sum + client.monthlyIncome,
        0
      );

      for (const client of data.clients) {
        const share =
          totalClientIncome > 0
            ? (client.monthlyIncome / totalClientIncome) * 100
            : 0;

        if (share >= 50) {
          risks.push({
            severity: "high",
            type: "client_concentration",
            title: "High client concentration",
            description: `${client.name} represents ${share.toFixed(1)}% of total monthly client income.`,
            recommendation:
              "Diversify your client base to reduce dependence on one customer.",
          });
        }
      }

      const monthlyExpenses = data.recurringExpenses
        .filter((expense) => expense.active)
        .reduce((sum, expense) => sum + expense.monthlyAmount, 0);

      const reserveMonths =
        monthlyExpenses > 0
          ? data.openingCash / monthlyExpenses
          : null;

      if (reserveMonths !== null && reserveMonths < 3) {
        risks.push({
          severity: reserveMonths < 1 ? "high" : "medium",
          type: "low_cash_reserve",
          title: "Low cash reserve",
          description: `Current cash covers approximately ${reserveMonths.toFixed(1)} months of recurring expenses.`,
          recommendation:
            "Build a reserve covering at least three months of recurring expenses.",
        });
      }

      return {
        success: true,
        mode: loaded.mode,
        dataSource: loaded.source,
        summary: {
          totalRisks: risks.length,
          high: risks.filter((risk) => risk.severity === "high").length,
          medium: risks.filter((risk) => risk.severity === "medium").length,
          low: risks.filter((risk) => risk.severity === "low").length,
          overdueInvoiceAmount: overdueInvoices.reduce(
            (sum, invoice) => sum + invoice.amount,
            0
          ),
          monthlyRecurringExpenses: monthlyExpenses,
          cashReserveMonths:
            reserveMonths === null
              ? null
              : Number(reserveMonths.toFixed(1)),
        },
        risks,
      };
    } catch (error) {
      return {
        success: false,
        mode,
        error: error instanceof Error ? error.message : "Unable to load financial data.",
      };
    }
  },
});
