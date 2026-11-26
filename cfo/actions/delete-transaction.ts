import { defineAction, fail } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";

export default defineAction({
  description:
    "Delete one transaction by id. Only call this when the USER asks to remove a specific transaction.",
  schema: z.object({
    id: z.string().describe("Transaction id, e.g. 't12'"),
  }),
  run: async ({ id }) => {
    const rows = await getDb().delete(schema.transactions).where(eq(schema.transactions.id, id)).returning();
    if (rows.length === 0) fail(`No transaction with id ${id}`);
    return { id, deleted: true };
  },
});
