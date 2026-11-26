import { defineAction, fail } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { categorize, parseDate } from "../server/lib/finance.js";

export default defineAction({
  description:
    "Add one transaction. amount is in whole dollars: positive for money in (income), negative for money out. Category is auto-detected when omitted. Set client for income from a client.",
  schema: z.object({
    date: z.string().describe("YYYY-MM-DD"),
    description: z.string().trim().min(1).max(200).describe("What the transaction was, e.g. 'Figma subscription'"),
    amount: z.coerce.number().describe("Positive = income, negative = expense, in dollars"),
    category: z.string().trim().max(60).optional().describe("Optional. Omit to auto-categorize."),
    client: z.string().trim().max(100).optional().describe("Optional client name for income."),
  }),
  run: async ({ date, description, amount, category, client }) => {
    const iso = parseDate(date);
    if (!iso) fail(`"${date}" is not a valid date. Use YYYY-MM-DD.`);
    const rounded = Math.round(amount);
    if (!Number.isFinite(rounded) || rounded === 0) fail("Amount must be a non-zero number.");

    const row = {
      id: `t_${crypto.randomUUID().slice(0, 8)}`,
      date: iso!,
      description,
      amount: rounded,
      category: category || categorize(description, rounded),
      client: client || null,
    };
    await getDb().insert(schema.transactions).values(row);
    return row;
  },
});
