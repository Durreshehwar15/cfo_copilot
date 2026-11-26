import { defineAction } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { findRisks, type Inv, type Txn } from "../server/lib/finance.js";

export default defineAction({
  description:
    "Detect overdue invoices, overlapping subscriptions and unusual expenses. Never create reminder recommendations automatically.",

  schema: z.object({}),

  run: async () => {
    const db = getDb();

    const [txns, invoices, existing] = await Promise.all([
      db.select().from(schema.transactions),
      db.select().from(schema.invoices),
      db.select().from(schema.proposedActions)
        .where(eq(schema.proposedActions.status, "pending")),
    ]);

    const risks = findRisks(txns as Txn[], invoices as Inv[]);

    // Reminder recommendations are deliberately excluded from automatic saving.
    const savableRisks = risks.filter((risk) => risk.kind !== "reminder");

    const knownTitles = new Set(existing.map((item) => item.title));

    const fresh = savableRisks.filter(
      (risk) => !knownTitles.has(risk.title),
    );

    if (fresh.length > 0) {
      await db.insert(schema.proposedActions).values(
        fresh.map((risk) => ({
          id: `a_${crypto.randomUUID().slice(0, 8)}`,
          kind: risk.kind,
          title: risk.title,
          detail: risk.detail,
          draft: risk.draft ?? null,
          status: "pending" as const,
        })),
      );
    }

    return {
      success: true,
      added: fresh.length,
      risks: risks.map((risk) => ({
        kind: risk.kind,
        title: risk.title,
        detail: risk.detail,
      })),
      remindersCreated: 0,
    };
  },
});
