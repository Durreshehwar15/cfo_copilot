import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { currentBalance, forecast, type Txn } from "../server/lib/finance.js";

export default defineAction({
  description:
    "Forecast cash for the next 90 days. For what-if questions pass excludeClient (e.g. 'Client X') to simulate losing a client, and/or extraMonthlyCost (e.g. 4000 for a new hire).",
  schema: z.object({
    excludeClient: z.string().optional().describe("Client name to remove from income, e.g. 'Client X'. Omit for no change."),
    extraMonthlyCost: z.coerce.number().optional().describe("Extra monthly cost in dollars, e.g. 4000. Omit for none."),
  }),
  http: { method: "GET" },
  run: async ({ excludeClient, extraMonthlyCost }) => {
    const txns = (await getDb().select().from(schema.transactions)) as Txn[];
    const f = forecast(txns, 90, { excludeClient, extraMonthlyCost });
    return { balance: Math.round(currentBalance(txns)), ...f };
  },
});
