
import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import {
  currentBalance,
  forecast,
  type Txn,
} from "../server/lib/finance.js";

export default defineAction({
  description:
    "Compare a baseline cash forecast with a business scenario, including losing a client, hiring an employee, adding monthly costs, or increasing expenses.",

  schema: z.object({
    days: z.number().int().min(1).max(365).default(90),
    dropClient: z.string().trim().min(1).optional(),
    newMonthlyCost: z.number().min(0).default(0),
    expenseIncreasePercent: z.number().min(0).max(500).default(0),
  }),

  http: { method: "POST" },

  run: async ({
    days,
    dropClient,
    newMonthlyCost,
    expenseIncreasePercent,
  }) => {
    try {
      const txns = (await getDb()
        .select()
        .from(schema.transactions)) as Txn[];

      // Resolve the requested client using a case-insensitive match.
      const clients = [
        ...new Set(
          txns
            .map((t) => t.client)
            .filter((c): c is string => Boolean(c)),
        ),
      ];

      const client = dropClient
        ? clients.find(
            (name) =>
              name.toLowerCase() === dropClient.toLowerCase(),
          )
        : undefined;

      if (dropClient && !client) {
        return {
          success: false,
          error: `Client "${dropClient}" was not found.`,
          availableClients: clients,
        };
      }

      // Calculate average monthly expenses over the last
      // three complete calendar months, matching the forecast engine.
      const today = new Date();
      const monthStart = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth() - 3,
          1,
        ),
      ).toISOString().slice(0, 10);

      const currentMonthStart = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          1,
        ),
      ).toISOString().slice(0, 10);

      const recentExpenses = txns
        .filter(
          (t) =>
            t.date >= monthStart &&
            t.date < currentMonthStart &&
            t.amount < 0 &&
            t.category !== "equipment",
        )
        .reduce((total, t) => total + Math.abs(t.amount), 0);

      const averageMonthlyExpenses = recentExpenses / 3;

      const additionalCostFromIncrease =
        averageMonthlyExpenses * (expenseIncreasePercent / 100);

      const totalAdditionalMonthlyCost =
        newMonthlyCost + additionalCostFromIncrease;

      // Baseline: existing business conditions.
      const baseline = forecast(txns, days);

      // Scenario: modified business conditions.
      const projected = forecast(
        txns,
        days,
        {
          ...(client ? { excludeClient: client } : {}),
          extraMonthlyCost: totalAdditionalMonthlyCost,
        },
      );

      const difference =
        projected.points[projected.points.length - 1]!.balance -
        baseline.points[baseline.points.length - 1]!.balance;

      return {
        success: true,
        dataSource: "Project B financial database",

        scenario: {
          forecastDays: days,
          droppedClient: client ?? null,
          newMonthlyCost,
          expenseIncreasePercent,
          averageMonthlyExpenses: Math.round(averageMonthlyExpenses),
          additionalCostFromIncrease:
            Math.round(additionalCostFromIncrease),
          totalAdditionalMonthlyCost:
            Math.round(totalAdditionalMonthlyCost),
        },

        baseline: {
          openingBalance: Math.round(currentBalance(txns)),
          endingBalance:
            baseline.points[baseline.points.length - 1]!.balance,
          monthlyNet: baseline.monthlyNet,
          runwayDay: baseline.runwayDay,
        },

        projectedScenario: {
          openingBalance: Math.round(currentBalance(txns)),
          endingBalance:
            projected.points[projected.points.length - 1]!.balance,
          monthlyNet: projected.monthlyNet,
          runwayDay: projected.runwayDay,
        },

        comparison: {
          endingBalanceDifference: difference,
          financialImpact:
            difference < 0
              ? "The scenario reduces projected ending cash."
              : difference > 0
                ? "The scenario increases projected ending cash."
                : "The scenario has no impact on projected ending cash.",
        },

        recommendation:
          projected.runwayDay !== null
            ? "Warning: projected cash becomes negative during this scenario. Review the decision."
            : "Projected cash remains positive throughout this scenario.",

        note:
          "This is an estimate based on historical transaction patterns, not a guarantee of future cash flow.",
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to simulate the financial scenario.",
      };
    }
  },
});
