import { defineAction, fail } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";

export default defineAction({
  description: "Change the category of one transaction, e.g. 'subscriptions', 'rent', 'food', 'income'.",
  schema: z.object({
    id: z.string().describe("Transaction id, e.g. 't12'"),
    category: z.string().describe("New category name"),
  }),
  run: async ({ id, category }) => {
    const db = getDb();
    const rows = await db.update(schema.transactions).set({ category }).where(eq(schema.transactions.id, id)).returning();
    if (rows.length === 0) fail(`No transaction with id ${id}`);
    return { id, category };
  },
});
