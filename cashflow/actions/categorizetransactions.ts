import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { loadActionFinancialData } from "../lib/data/load-action-financial-data.ts";

function categorizeTransaction(description: string, existingCategory: string) {
  const text = `${description} ${existingCategory}`.toLowerCase();

  if (/salary|payroll|employee|wages/.test(text)) {
    return {
      category: "Payroll",
      reason: "The transaction appears related to employee compensation.",
    };
  }

  if (/tax|gst|vat|income tax/.test(text)) {
    return {
      category: "Taxes",
      reason: "The transaction appears related to tax payments.",
    };
  }

  if (/adobe|figma|software|subscription|license/.test(text)) {
    return {
      category: "Software",
      reason: "The transaction is associated with software or subscriptions.",
    };
  }

  if (/marketing|advertising|campaign|promotion/.test(text)) {
    return {
      category: "Marketing",
      reason: "The transaction appears related to marketing or advertising.",
    };
  }

  if (/office|rent|electricity|utilities|operating/.test(text)) {
    return {
      category: "Operations",
      reason: "The transaction appears related to general business operations.",
    };
  }

  if (/hosting|cloud|server|infrastructure/.test(text)) {
    return {
      category: "Technology",
      reason: "The transaction appears related to technology infrastructure.",
    };
  }

  if (
    /payment|client|invoice|revenue/.test(text) ||
    existingCategory.toLowerCase().includes("income")
  ) {
    return {
      category: "Revenue",
      reason: "The transaction appears to represent client or business income.",
    };
  }

  return {
    category: "Other",
    reason: "No matching categorization rule was found.",
  };
}

export default defineAction({
  description:
    "Categorize actual financial transactions into Revenue, Software, Payroll, Operations, Marketing, Taxes, Technology, or Other. Explain every classification. Select demo or real company data explicitly.",

  schema: z.object({
    mode: z.enum(["demo", "real"]).default("demo")
      .describe("Use demo sample data or real imported company data"),
  }),

  http: { method: "POST" },

  run: async ({ mode }) => {
    try {
      const loaded = await loadActionFinancialData(mode);
      const transactions = loaded.data.transactions;

      const categorized = transactions.map((transaction) => {
        const result = categorizeTransaction(
          transaction.description,
          transaction.category
        );

        return {
          id: transaction.id,
          date: transaction.date,
          description: transaction.description,
          amount: transaction.amount,
          type: transaction.type,
          originalCategory: transaction.category,
          suggestedCategory: result.category,
          reason: result.reason,
        };
      });

      const categorySummary = categorized.reduce<Record<string, number>>(
        (totals, transaction) => {
          totals[transaction.suggestedCategory] =
            (totals[transaction.suggestedCategory] || 0) + 1;

          return totals;
        },
        {}
      );

      return {
        success: true,
        mode: loaded.mode,
        dataSource: loaded.source,
        totalTransactions: categorized.length,
        summary: categorySummary,
        transactions: categorized,
        note: "Categories are rule-based suggestions. Review them before updating financial records.",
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
