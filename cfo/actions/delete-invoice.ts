import { defineAction, fail } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";

export default defineAction({
  description: "Delete an invoice by its ID.",
  schema: z.object({
    id: z.string().min(1),
  }),

  run: async ({ id }) => {
    const rows = await getDb()
      .delete(schema.invoices)
      .where(eq(schema.invoices.id, id))
      .returning();

    if (rows.length === 0) fail(`Invoice ${id} was not found.`);

    return { success: true, deletedId: id };
  },
});
