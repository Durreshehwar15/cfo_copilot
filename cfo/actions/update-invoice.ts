import { defineAction, fail } from "@agent-native/core/action";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { parseDate } from "../server/lib/finance.js";

export default defineAction({
  description: "Update an invoice's client, amount, due date or paid status.",

  schema: z.object({
    id: z.string().min(1),
    client: z.string().trim().min(1).max(100).optional(),
    amount: z.coerce.number().positive().optional(),
    dueDate: z.string().optional(),
    status: z.enum(["paid", "unpaid"]).optional(),
  }),

  run: async ({ id, client, amount, dueDate, status }) => {
    const changes: {
      client?: string;
      amount?: number;
      dueDate?: string;
      status?: "paid" | "unpaid";
    } = {};

    if (client !== undefined) {
      changes.client = client;
    }

    if (amount !== undefined) {
      const roundedAmount = Math.round(amount);

      if (roundedAmount <= 0) {
        fail("Invoice amount must be at least 1.");
      }

      changes.amount = roundedAmount;
    }

    if (dueDate !== undefined) {
      const iso = parseDate(dueDate);

      if (!iso) {
        fail("Invalid due date. Use YYYY-MM-DD.");
      }

      changes.dueDate = iso;
    }

    if (status !== undefined) {
      changes.status = status;
    }

    if (Object.keys(changes).length === 0) {
      fail("Provide at least one invoice field to update.");
    }

    const rows = await getDb()
      .update(schema.invoices)
      .set(changes)
      .where(eq(schema.invoices.id, id))
      .returning();

    if (rows.length === 0) {
      fail(`Invoice ${id} was not found.`);
    }

    return {
      success: true,
      invoice: rows[0],
    };
  },
});

