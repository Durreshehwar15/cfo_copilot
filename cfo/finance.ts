// Pure finance logic. No database or framework imports, so it is easy to test.

export type Txn = {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  client: string | null;
};

export type Inv = {
  id: string;
  client: string;
  amount: number;
  dueDate: string;
  status: "paid" | "unpaid";
};

export type Risk = {
  kind: "reminder" | "cancel_subscription" | "review_spike";
  title: string;
  detail: string;
  draft?: string;
};

export const OPENING_BALANCE = 6000;

const RULES: [RegExp, string][] = [
  [/retainer|payment/i, "income"],
  [/rent|coworking/i, "rent"],
  [/notion|coda|figma|canva|subscription/i, "subscriptions"],
  [/aws|hosting/i, "infrastructure"],
  [/grocer|food/i, "food"],
  [/uber|taxi/i, "transport"],
  [/owner draw/i, "owner draw"],
  [/insurance/i, "insurance"],
  [/apple store|macbook/i, "equipment"],
];

export function categorize(description: string): string {
  for (const [re, cat] of RULES) if (re.test(description)) return cat;
  return "other";
}

export function currentBalance(txns: Txn[]) {
  return OPENING_BALANCE + txns.reduce((s, t) => s + t.amount, 0);
}

export type Scenario = {
  excludeClient?: string | undefined;
  extraMonthlyCost?: number | undefined;
};

export function forecast(
  txns: Txn[],
  days = 90,
  scenario: Scenario = {},
  today: Date = new Date(),
) {
  // Average over the last 3 COMPLETE calendar months (excludes the current,
  // partial month) so the result doesn't depend on the day of the month.
  const y = today.getUTCFullYear();
  const m = today.getUTCMonth();
  const startIso = new Date(Date.UTC(y, m - 3, 1)).toISOString().slice(0, 10);
  const endIso = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10); // exclusive
  // Ignore one-off equipment purchases.
  const recent = txns.filter(
    (t) => t.date >= startIso && t.date < endIso && t.category !== "equipment",
  );

  const income =
    recent
      .filter((t) => t.amount > 0 && t.client !== scenario.excludeClient)
      .reduce((s, t) => s + t.amount, 0) / 3;
  const expenses =
    recent.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0) / 3;

  const monthlyNet = income + expenses - (scenario.extraMonthlyCost ?? 0);
  const dailyNet = monthlyNet / 30;

  let balance = currentBalance(txns);
  const points: { day: number; balance: number }[] = [];
  let runwayDay: number | null = null;

  for (let d = 0; d <= days; d++) {
    if (d > 0) balance += dailyNet;
    if (runwayDay === null && balance < 0) runwayDay = d;
    if (d % 3 === 0) points.push({ day: d, balance: Math.round(balance) });
  }
  return { points, monthlyNet: Math.round(monthlyNet), runwayDay };
}

export function draftReminder(client: string, amount: number, due: string) {
  return `Hi ${client} team,\n\nA quick reminder that our invoice for $${amount} was due on ${due}. Could you let me know when I can expect payment?\n\nThanks so much,\nPrashant`;
}

export function findRisks(
  txns: Txn[],
  invoices: Inv[],
  now: Date = new Date(),
): Risk[] {
  const out: Risk[] = [];
  const today = now.toISOString().slice(0, 10);

  // 1. Late invoices. The title must stay identical from day to day (days-late
  // goes in `detail`) so flag-risks can de-duplicate by title.
  for (const inv of invoices) {
    if (inv.status === "unpaid" && inv.dueDate < today) {
      const daysLate = Math.floor(
        (+new Date(today) - +new Date(inv.dueDate)) / 86400000,
      );
      out.push({
        kind: "reminder",
        title: `Invoice from ${inv.client} is overdue ($${inv.amount}, due ${inv.dueDate})`,
        detail: `$${inv.amount} was due ${inv.dueDate} (${daysLate} days late).`,
        draft: draftReminder(inv.client, inv.amount, inv.dueDate),
      });
    }
  }

  // 2. Overlapping subscriptions (same job, different tools)
  const groups: Record<string, string[]> = {
    "notes tools": ["notion", "coda"],
    "design tools": ["figma", "canva"],
  };
  for (const [name, tools] of Object.entries(groups)) {
    const found = tools.filter((tool) =>
      txns.some(
        (t) =>
          t.category === "subscriptions" &&
          t.description.toLowerCase().includes(tool),
      ),
    );
    if (found.length > 1) {
      out.push({
        kind: "cancel_subscription",
        title: `You pay for overlapping ${name}: ${found.join(" + ")}`,
        detail: "Consider cancelling one of them.",
      });
    }
  }

  // 3. Spikes: an expense over $500 that is either the first of its category
  // or more than 2.5x the median of the OTHER expenses in that category.
  const median = (a: number[]) =>
    [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
  for (const t of txns) {
    if (t.amount >= 0 || -t.amount <= 500) continue;
    const others = txns
      .filter((o) => o.amount < 0 && o.category === t.category && o.id !== t.id)
      .map((o) => -o.amount);
    const unusual = others.length === 0 || -t.amount > 2.5 * median(others);
    if (unusual) {
      out.push({
        kind: "review_spike",
        title: `Unusual expense: ${t.description}`,
        detail: `$${-t.amount} on ${t.date}, far above your normal ${t.category} spending.`,
      });
    }
  }
  return out;
}

// ---- Demo data: a fake freelancer with a story in it ----
const iso = (d: Date) => d.toISOString().slice(0, 10);
const makeMonthsAgo = (today: Date) => (m: number, day: number) =>
  iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - m, day)));

export function buildSeed(today: Date = new Date()) {
  const monthsAgo = makeMonthsAgo(today);
  const txns: Txn[] = [];
  let n = 0;
  const add = (
    date: string,
    description: string,
    amount: number,
    client: string | null = null,
  ) =>
    txns.push({
      id: `t${++n}`,
      date,
      description,
      amount,
      category: categorize(description),
      client,
    });

  for (let m = 6; m >= 1; m--) {
    add(monthsAgo(m, 1), "Payment Acme Corp retainer", 4000, "Acme Corp");
    add(monthsAgo(m, 15), "Payment Bright Studio", 2500, "Bright Studio");
    if (m !== 2) add(monthsAgo(m, 20), "Payment Client X project", 1800, "Client X");
    add(monthsAgo(m, 3), "Rent coworking space", -1200);
    add(monthsAgo(m, 5), "Notion subscription", -16);
    add(monthsAgo(m, 5), "Coda subscription", -20);
    add(monthsAgo(m, 7), "Figma subscription", -45);
    add(monthsAgo(m, 7), "Canva Pro subscription", -13);
    add(monthsAgo(m, 9), "AWS hosting", -90 - m * 5);
    add(monthsAgo(m, 12), "Groceries and food", -350);
    add(monthsAgo(m, 18), "Uber rides", -80);
    add(monthsAgo(m, 22), "Health insurance", -220);
    add(monthsAgo(m, 25), "Owner draw transfer", -4000);
  }
  add(monthsAgo(3, 10), "Apple Store MacBook", -2400);

  const invoices: Inv[] = [
    { id: "inv1", client: "Client X", amount: 1800, dueDate: monthsAgo(1, 20), status: "unpaid" },
    { id: "inv2", client: "Acme Corp", amount: 4000, dueDate: monthsAgo(0, 28), status: "unpaid" },
    { id: "inv3", client: "Bright Studio", amount: 2500, dueDate: monthsAgo(1, 15), status: "paid" },
  ];
  return { txns, invoices };
}
