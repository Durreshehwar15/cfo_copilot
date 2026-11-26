import { defineAction, fail } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";

export default defineAction({
  description:
    "Approve or reject a proposed action. Only call this when the USER has said to; never approve on the user's behalf.",
  schema: z.object({
    id: z.string().describe("Proposed action id, e.g. 'a1'"),
    decision: z.enum(["approved", "rejected"]).describe("'approved' or 'rejected'"),
  }),
  run: async ({ id, decision }) => {
    const rows = await getDb()
      .update(schema.proposedActions)
      .set({ status: decision })
      .where(eq(schema.proposedActions.id, id))
      .returning();
    if (rows.length === 0) fail(`No proposed action with id ${id}`);
    return { id, status: decision };
  },
});
