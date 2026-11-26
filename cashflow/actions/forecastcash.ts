import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { projectCash } from "../lib/forecast.ts";
import { loadActionFinancialData } from "../lib/data/load-action-financial-data.ts";

export default defineAction({
  description:
    "Forecast business cash flow for up to 365 days. Use this when the user asks about cash runway, future cash balance, losing a client, or hiring costs. Select demo or real company data explicitly.",

  schema: z.object({
    mode: z.enum(["demo", "real"]).default("demo")
      .describe("Use demo sample data or real imported company data"),

    days: z.number().int().min(1).max(365).default(90)
      .describe("Number of days to forecast"),

    dropClient: z.string().optional()
      .describe("Client name or ID to simulate losing"),

    newMonthlyCost: z.number().min(0).optional()
      .describe("Additional monthly expense, such as a new employee salary"),
  }),

  http: { method: "POST" },

  run: async ({ mode, days, dropClient, newMonthlyCost }) => {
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

      const result = projectCash(data, {
  days,
  ...(client ? { dropClient: client.id } : {}),
  ...(newMonthlyCost !== undefined ? { newMonthlyCost } : {}),
});

      return {
        success: true,
        mode: loaded.mode,
        dataSource: loaded.source,
        scenario: {
          days,
          droppedClient: client?.name ?? null,
          additionalMonthlyCost: newMonthlyCost ?? 0,
        },
        openingCash: result.openingCash,
        endingBalance: result.endingBalance,
        runwayDate: result.runwayDate,
        runwayDays: result.runwayDays,
        cashStatus:
          result.runwayDate === null
            ? "Cash remains positive throughout the forecast."
            : `Cash reaches zero on ${result.runwayDate}.`,
        forecast: result.forecast,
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
