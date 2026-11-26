import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { categorize, parseCsv, splitDuplicates } from "../server/lib/finance.js";

export default defineAction({
  description:
    "Import transactions from CSV text. Needs a header row with date, description and either amount or debit/credit (withdrawal/deposit) columns; category and client are optional. Dates: YYYY-MM-DD or day-first DD/MM/YYYY. Rows already in the database (same date, description and amount) are skipped, so re-importing a file is safe. Cents are rounded to whole dollars.",
  schema: z.object({
    csv: z.string().min(1).max(1_000_000).describe("The full CSV file contents, including the header row"),
  }),
  run: async ({ csv }) => {
    const parsed = parseCsv(csv);
    const db = getDb();

    const existing = await db
      .select({
        date: schema.transactions.date,
        description: schema.transactions.description,
        amount: schema.transactions.amount,
      })
      .from(schema.transactions);

    const { fresh, duplicates } = splitDuplicates(existing, parsed.rows);

    const values = fresh.map((r) => ({
      id: `t_${crypto.randomUUID().slice(0, 8)}`,
      date: r.date,
      description: r.description,
      amount: r.amount,
      category: r.category ?? categorize(r.description, r.amount),
      client: r.client,
    }));

    for (let i = 0; i < values.length; i += 500) {
      await db
        .insert(schema.transactions)
        .values(values.slice(i, i + 500));
    }

    return {
      success: true,
      added: fresh.length,
      duplicates,
      badRows: parsed.totalErrors,
      errors: parsed.errors,
    };
  },
});

