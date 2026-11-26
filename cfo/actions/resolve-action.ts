
import { defineAction, fail } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";

export default defineAction({
  description:
    "Approve or reject a proposed financial action. Only do this when the user explicitly requests it.",

  schema: z.object({
    id: z.string(),
    decision: z.enum(["approved", "rejected"]),
  }),

  run: async ({ id, decision }) => {
    const rows = await getDb()
      .update(schema.proposedActions)
      .set({ status: decision })
      .where(eq(schema.proposedActions.id, id))
      .returning();

    if (rows.length === 0) {
      fail(`No proposed action with id ${id}`);
    }

    return {
      success: true,
      id,
      status: decision,
    };
  },
});
