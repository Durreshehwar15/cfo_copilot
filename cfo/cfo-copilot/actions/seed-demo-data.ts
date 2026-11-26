import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { buildSeed, findRisks } from "../server/lib/finance.js";

export default defineAction({
  description:
    "Load the demo freelancer's 6 months of transactions and invoices, and queue risk actions. Safe to call repeatedly; does nothing if data already exists.",
  schema: z.object({}),
  run: async () => {
    const db = getDb();
    const existing = await db.select({ id: schema.transactions.id }).from(schema.transactions).limit(1);
    if (existing.length > 0) return { seeded: false };

    const { txns, invoices } = buildSeed();
    await db.insert(schema.transactions).values(txns);
    await db.insert(schema.invoices).values(invoices);

    const risks = findRisks(txns, invoices);
    if (risks.length) {
      await db.insert(schema.proposedActions).values(
        risks.map((r, i) => ({ ...r, id: `a${i + 1}`, draft: r.draft ?? null, status: "pending" as const })),
      );
    }
    return { seeded: true, transactions: txns.length, proposed: risks.length };
  },
});
