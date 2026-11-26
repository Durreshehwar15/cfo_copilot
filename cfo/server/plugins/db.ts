import { runMigrations } from "@agent-native/core/db";

export default runMigrations(
  [
    {
      version: 1,
      name: "cfo-copilot-tables",
      sql: `CREATE TABLE IF NOT EXISTS cfo_transactions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  amount INTEGER NOT NULL,
  category TEXT NOT NULL DEFAULT 'uncategorized',
  client TEXT
);
CREATE TABLE IF NOT EXISTS cfo_invoices (
  id TEXT PRIMARY KEY,
  client TEXT NOT NULL,
  amount INTEGER NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unpaid'
);
CREATE TABLE IF NOT EXISTS cfo_proposed_actions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT NOT NULL,
  draft TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
)`,
    },
  ],
  { table: "cfo_copilot_migrations" },
);
