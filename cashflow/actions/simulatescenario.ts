import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { projectCash } from "../lib/forecast.ts";
import { loadActionFinancialData } from "../lib/data/load-action-financial-data.ts";

export default defineAction({
  description:
    "Simulate financial business scenarios and compare their cash-flow impact against the baseline. Use actual company financial data. Select demo or real company data explicitly.",

  schema: z.object({
    mode: z.enum(["demo", "real"]).default("demo")
      .describe("Use demo sample data or real imported company data"),

    days: z.number().int().min(1).max(365).default(90)
      .describe("Number of days to simulate"),

    dropClient: z.string().optional()
      .describe("Client name or ID to simulate losing"),

    newMonthlyCost: z.number().min(0).optional()
      .describe("Additional monthly cost, such as a new employee salary"),

    expenseIncreasePercent: z.number().min(0).max(500).optional()
      .describe("Percentage increase in existing monthly recurring expenses"),
  }),

  http: { method: "POST" },

  run: async ({
    mode,
    days,
    dropClient,
    newMonthlyCost,
    expenseIncreasePercent,
  }) => {
    try {
      const loaded = await loadActionFinancialData(mode);
      const data = loaded.data;

      const client = dropClient
        ? data.clients.find(
            (item) =>
              item.id.toLowerCase() === dropClient.toLowerCase() ||
              item.name.toLowerCase() === dropClient.toLowerCase()
          )
        : undefined;

      if (dropClient && !client) {
        return {
          success: false,
          mode,
          error: `Client "${dropClient}" was not found.`,
          availableClients: data.clients.map((item) => ({
            id: item.id,
            name: item.name,
          })),
        };
      }

      const monthlyExpenses = data.recurringExpenses
        .filter((expense) => expense.active)
        .reduce((total, expense) => total + expense.monthlyAmount, 0);

      const increasedExpenses =
        monthlyExpenses * ((expenseIncreasePercent ?? 0) / 100);

      const totalAdditionalMonthlyCost =
        (newMonthlyCost ?? 0) + increasedExpenses;

      const baseline = projectCash(data, { days });

      const scenario = projectCash(data, {
  days,
  ...(client ? { dropClient: client.id } : {}),
  newMonthlyCost: totalAdditionalMonthlyCost,
});

      const difference = scenario.endingBalance - baseline.endingBalance;

      return {
        success: true,
        mode: loaded.mode,
        dataSource: loaded.source,

        scenario: {
          forecastDays: days,
          droppedClient: client?.name ?? null,
          additionalEmployeeOrOtherCost: newMonthlyCost ?? 0,
          expenseIncreasePercent: expenseIncreasePercent ?? 0,
          additionalExpenseFromIncrease:
            Math.round(increasedExpenses * 100) / 100,
          totalAdditionalMonthlyCost:
            Math.round(totalAdditionalMonthlyCost * 100) / 100,
        },

        baseline: {
          openingCash: baseline.openingCash,
          endingBalance: baseline.endingBalance,
          runwayDate: baseline.runwayDate,
          runwayDays: baseline.runwayDays,
        },

        projectedScenario: {
          openingCash: scenario.openingCash,
          endingBalance: scenario.endingBalance,
          runwayDate: scenario.runwayDate,
          runwayDays: scenario.runwayDays,
        },

        comparison: {
          endingBalanceDifference: Math.round(difference * 100) / 100,
          financialImpact:
            difference < 0
              ? "The scenario reduces projected ending cash."
              : difference > 0
                ? "The scenario increases projected ending cash."
                : "The scenario has no impact on projected ending cash.",
        },

        recommendation:
          scenario.runwayDate !== null
            ? "Warning: projected cash reaches zero during this scenario. Review the decision before proceeding."
            : "Projected cash remains positive throughout this scenario. Review other business risks before making a decision.",

        note:
          "This is a projection based on the selected financial data and forecast assumptions, not a guarantee of future cash flow.",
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
