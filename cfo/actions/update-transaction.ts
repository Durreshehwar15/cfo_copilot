import { defineAction, fail } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";

export default defineAction({
  description:
    "Change the category of one transaction. Use a single category such as subscriptions, rent, food, income, equipment or other.",

  schema: z.object({
    id: z.string().min(1).describe("Transaction id"),
    category: z.string().trim().min(1).max(60).describe("New category name"),
  }),

  run: async ({ id, category }) => {
    const db = getDb();

    const rows = await db
      .update(schema.transactions)
      .set({ category })
      .where(eq(schema.transactions.id, id))
      .returning();

    if (rows.length === 0) {
      fail(`No transaction with id ${id}`);
    }

    return rows[0];
  },
});
