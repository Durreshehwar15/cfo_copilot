import { defineAction } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { categorize } from "../server/lib/finance.js";

export default defineAction({
  description: "Automatically categorize every transaction whose category is still 'uncategorized'.",
  schema: z.object({}),
  run: async () => {
    const db = getDb();
    const rows = await db.select().from(schema.transactions).where(eq(schema.transactions.category, "uncategorized"));
    for (const r of rows) {
      await db.update(schema.transactions).set({ category: categorize(r.description, r.amount) }).where(eq(schema.transactions.id, r.id));
    }
    return { changed: rows.length };
  },
});
