
import { integer, pgTable, text } from "drizzle-orm/pg-core";

export const transactions = pgTable("cfo_transactions", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  description: text("description").notNull(),
  amount: integer("amount").notNull(),
  category: text("category").notNull().default("uncategorized"),
  client: text("client"),
});

export const invoices = pgTable("cfo_invoices", {
  id: text("id").primaryKey(),
  client: text("client").notNull(),
  amount: integer("amount").notNull(),
  dueDate: text("due_date").notNull(),
  status: text("status", { enum: ["paid", "unpaid"] })
    .notNull()
    .default("unpaid"),
});

export const proposedActions = pgTable("cfo_proposed_actions", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  draft: text("draft"),
  status: text("status", {
    enum: ["pending", "approved", "rejected"],
  })
    .notNull()
    .default("pending"),
});
