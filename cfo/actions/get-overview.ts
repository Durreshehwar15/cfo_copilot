import { defineAction } from "@agent-native/core/action";
import { desc } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";

export default defineAction({
  description:
    "Return all transactions, invoices and proposed actions. Use this before answering questions about the user's finances.",

  schema: z.object({}),
  http: { method: "GET" },

  run: async () => {
    const db = getDb();

    const [txns, invoices, proposed] = await Promise.all([
      db
        .select()
        .from(schema.transactions)
        .orderBy(desc(schema.transactions.date)),

      db.select().from(schema.invoices),

      db.select().from(schema.proposedActions),
    ]);

    return { txns, invoices, proposed };
  },
});
