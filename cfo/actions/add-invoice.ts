import { defineAction, fail } from "@agent-native/core/action";
import { z } from "zod";

import { getDb, schema } from "../server/db/index.js";
import { parseDate } from "../server/lib/finance.js";

export default defineAction({
  description: "Create a customer invoice with client, amount, due date and unpaid status.",
  schema: z.object({
    client: z.string().trim().min(1).max(100),
    amount: z.coerce.number().positive(),
    dueDate: z.string(),
  }),

  run: async ({ client, amount, dueDate }) => {
    const iso = parseDate(dueDate);
    if (!iso) fail("Invalid due date. Use YYYY-MM-DD.");

    const roundedAmount = Math.round(amount);
    if (roundedAmount <= 0) fail("Invoice amount must be at least 1.");

    const invoice = {
      id: `i_${crypto.randomUUID().slice(0, 8)}`,
      client,
      amount: roundedAmount,
      dueDate: iso,
      status: "unpaid" as const,
    };

    await getDb().insert(schema.invoices).values(invoice);

    return { success: true, invoice };
  },
});
