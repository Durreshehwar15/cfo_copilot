import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import {
  currentBalance,
  forecast,
  type Inv,
  type Txn,
} from "../server/lib/finance.js";

export default defineAction({
  description:
    "Forecast cash for 90 days. Shows historical projection separately from conditional expected receipts from unpaid invoices due within the forecast period. Overdue and paid invoices are excluded.",

  schema: z.object({
    excludeClient: z.string().optional().describe("Client to exclude from forecast income and expected invoice receipts."),
    extraMonthlyCost: z.coerce.number().optional().describe("Additional monthly cost in dollars."),
  }),

  http: { method: "GET" },

  run: async ({ excludeClient, extraMonthlyCost }) => {
    const db = getDb();

    const [transactions, invoices] = await Promise.all([
      db.select().from(schema.transactions),
      db.select().from(schema.invoices),
    ]);

    const txns = transactions as Txn[];
    const invs = invoices as Inv[];

    const result = forecast(
      txns,
      90,
      { excludeClient, extraMonthlyCost },
      new Date(),
      invs,
    );

    return {
      balance: Math.round(currentBalance(txns)),
      startingBalance: Math.round(currentBalance(txns)),
      ...result,
      note: "Invoice receipts are conditional estimates based on due dates, not guaranteed payments. Historical projection excludes invoice receipts.",
    };
  },
});

