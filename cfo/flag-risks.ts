import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { findRisks, type Inv, type Txn } from "../server/lib/finance.js";

export default defineAction({
  description:
    "Scan for late invoices, overlapping subscriptions and unusual spikes, and queue new proposed actions for the user to approve or reject.",
  schema: z.object({}),
  run: async () => {
    const db = getDb();
    const txns = (await db.select().from(schema.transactions)) as Txn[];
    const invoices = (await db.select().from(schema.invoices)) as Inv[];
    const existing = await db.select().from(schema.proposedActions);
    const known = new Set(existing.map((e) => e.title));

    const fresh = findRisks(txns, invoices).filter((r) => !known.has(r.title));
    if (fresh.length) {
      await db.insert(schema.proposedActions).values(
        fresh.map((r) => ({
          ...r,
          // Random ids can't collide with existing rows, even after deletions.
          id: `a_${crypto.randomUUID().slice(0, 8)}`,
          draft: r.draft ?? null,
          status: "pending" as const,
        })),
      );
    }
    return { added: fresh.length, titles: fresh.map((f) => f.title) };
  },
});
