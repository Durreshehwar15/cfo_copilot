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
  [/grocer|food|uber eats|doordash|swiggy|zomato/i, "food"],
  [/uber|taxi/i, "transport"],
  [/owner draw/i, "owner draw"],
  [/insurance/i, "insurance"],
  [/apple store|macbook/i, "equipment"],
];

export function categorize(description: string, amount?: number): string {
  for (const [re, cat] of RULES) {
    // An outgoing payment ("Payment to contractor") is never income.
    if (cat === "income" && amount !== undefined && amount < 0) continue;
    if (re.test(description)) return cat;
  }
  return amount !== undefined && amount > 0 ? "income" : "other";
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
  invoices: Inv[] = [],
) {
  const y = today.getUTCFullYear();
  const m = today.getUTCMonth();
  const startIso = new Date(Date.UTC(y, m - 3, 1)).toISOString().slice(0, 10);
  const endIso = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);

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

  const todayIso = today.toISOString().slice(0, 10);
  const endDate = new Date(today);
  endDate.setUTCDate(endDate.getUTCDate() + days);
  const endDateIso = endDate.toISOString().slice(0, 10);

  const expectedInvoiceReceipts = invoices
    .filter(
      (inv) =>
        inv.status === "unpaid" &&
        inv.amount > 0 &&
        inv.dueDate >= todayIso &&
        inv.dueDate <= endDateIso &&
        inv.client !== scenario.excludeClient,
    )
    .map((inv) => ({
      client: inv.client,
      amount: inv.amount,
      dueDate: inv.dueDate,
    }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const receiptsByDay = new Map<number, number>();

  for (const invoice of expectedInvoiceReceipts) {
    const dueDay = Math.round(
      (Date.parse(`${invoice.dueDate}T00:00:00Z`) -
        Date.parse(`${todayIso}T00:00:00Z`)) / 86400000,
    );
    receiptsByDay.set(
      dueDay,
      (receiptsByDay.get(dueDay) ?? 0) + invoice.amount,
    );
  }

  let balance = currentBalance(txns);
  let adjustedBalance = balance;
  const points: { day: number; balance: number }[] = [];
  const pointsWithExpectedInvoices: { day: number; balance: number }[] = [];
  let runwayDay: number | null = null;
  let runwayDayWithExpectedInvoices: number | null = null;

  for (let d = 0; d <= days; d++) {
    if (d > 0) {
      balance += dailyNet;
      adjustedBalance += dailyNet;
    }

    adjustedBalance += receiptsByDay.get(d) ?? 0;

    if (runwayDay === null && balance < 0) runwayDay = d;
    if (
      runwayDayWithExpectedInvoices === null &&
      adjustedBalance < 0
    ) {
      runwayDayWithExpectedInvoices = d;
    }

    if (d % 3 === 0) {
      points.push({ day: d, balance: Math.round(balance) });
      pointsWithExpectedInvoices.push({
        day: d,
        balance: Math.round(adjustedBalance),
      });
    }
  }

  return {
    points,
    monthlyNet: Math.round(monthlyNet),
    runwayDay,
    endingBalance: Math.round(balance),
    pointsWithExpectedInvoices,
    endingBalanceWithExpectedInvoices: Math.round(adjustedBalance),
    runwayDayWithExpectedInvoices,
    expectedInvoiceReceipts,
    expectedInvoiceTotal: expectedInvoiceReceipts.reduce(
      (sum, invoice) => sum + invoice.amount,
      0,
    ),
  };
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


// ---- CSV import ----

export type ParsedTxn = {
  date: string;
  description: string;
  amount: number; // whole dollars, + income / - expense
  category: string | null;
  client: string | null;
};

export const MAX_CSV_ROWS = 5000;

/** YYYY-MM-DD, YYYY/MM/DD, or day-first DD/MM/YYYY (also - and .). Real calendar dates only. */
export function parseDate(raw: string): string | null {
  const s = raw.trim();
  let y: number, m: number, d: number;
  let mt = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (mt) {
    y = +mt[1]!; m = +mt[2]!; d = +mt[3]!;
  } else if ((mt = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s))) {
    d = +mt[1]!; m = +mt[2]!; y = +mt[3]!;
  } else {
    return null;
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

/** "$1,200.50", "(1,200)", "-â‚¹1,00,000", "+45" -> number. Null if not a number. */
export function parseAmount(raw: string): number | null {
  let s = raw.trim();
  if (!s) return null;

  let neg = false;

  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }

  // Remove currency symbols, spaces and grouping separators.
  s = s.replace(/[\s,$\u20AC\u00A3\u20B9]/g, "");

  if (s.startsWith("-")) {
    neg = true;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }

  // Accept both international and Indian digit grouping.
  if (!/^\d[\d,]*(\.\d+)?$/.test(s)) return null;

  s = s.replace(/,/g, "");

  if (!/^\d+(\.\d+)?$/.test(s)) return null;

  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
}

function splitCsv(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delim) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const HEADERS = {
  date: ["date", "transaction date", "txn date", "value date", "posting date"],
  description: ["description", "memo", "details", "narration", "particulars", "payee", "name"],
  amount: ["amount"],
  debit: ["debit", "withdrawal", "withdrawals", "withdrawal amt.", "money out"],
  credit: ["credit", "deposit", "deposits", "deposit amt.", "money in"],
  category: ["category"],
  client: ["client", "customer"],
} as const;

export type CsvResult = {
  rows: ParsedTxn[];
  errors: string[]; // first 20 only
  totalErrors: number;
};

/**
 * Parse a bank-style CSV. Needs a header row with date + description + either
 * `amount` or `debit`/`credit` (a.k.a. withdrawal/deposit) columns. `category`
 * and `client` are optional. Good rows are returned; bad rows are reported.
 */
export function parseCsv(input: string): CsvResult {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = [",", ";", "\t"]
    .map((d) => [d, firstLine.split(d).length] as const)
    .sort((a, b) => b[1] - a[1])[0]![0];

  const table = splitCsv(text, delim);
  const header = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  const col = (names: readonly string[]) => header.findIndex((h) => names.includes(h));
  const idx = Object.fromEntries(
    Object.entries(HEADERS).map(([k, v]) => [k, col(v)]),
  ) as Record<keyof typeof HEADERS, number>;

  const hasAmount = idx.amount >= 0 || idx.debit >= 0 || idx.credit >= 0;
  if (idx.date < 0 || idx.description < 0 || !hasAmount) {
    return {
      rows: [],
      errors: [
        `Couldn't find the needed columns. Need: date, description, and amount (or debit/credit). Found: ${header.filter(Boolean).join(", ") || "nothing"}.`,
      ],
      totalErrors: 1,
    };
  }

  const body = table.slice(1);
  if (body.length > MAX_CSV_ROWS) {
    return {
      rows: [],
      errors: [`Too many rows (${body.length}). The limit is ${MAX_CSV_ROWS} per import.`],
      totalErrors: 1,
    };
  }

  const rows: ParsedTxn[] = [];
  const errors: string[] = [];
  let totalErrors = 0;
  const bad = (n: number, why: string) => {
    totalErrors++;
    if (errors.length < 20) errors.push(`Row ${n}: ${why}`);
  };

  body.forEach((r, i) => {
    if (r.every((c) => c.trim() === "")) return;
    const n = i + 2; // 1-based, counting the header row
    const cell = (k: keyof typeof HEADERS) => (idx[k] >= 0 ? (r[idx[k]] ?? "").trim() : "");

    const date = parseDate(cell("date"));
    if (!date) return bad(n, `bad date "${cell("date")}" (use YYYY-MM-DD or day-first DD/MM/YYYY)`);
    const description = cell("description");
    if (!description) return bad(n, "missing description");

    let amount: number | null = null;
    if (cell("amount") !== "") {
      amount = parseAmount(cell("amount"));
      if (amount === null) return bad(n, `bad amount "${cell("amount")}"`);
    } else {
      const debit = cell("debit") === "" ? 0 : parseAmount(cell("debit"));
      const credit = cell("credit") === "" ? 0 : parseAmount(cell("credit"));
      if (debit === null || credit === null) return bad(n, "bad debit/credit amount");
      amount = credit - Math.abs(debit);
    }
    amount = Math.round(amount);
    if (amount === 0) return bad(n, "amount is zero");

    rows.push({
      date,
      description,
      amount,
      category: cell("category") || null,
      client: cell("client") || null,
    });
  });

  return { rows, errors, totalErrors };
}

type KeyedTxn = { date: string; description: string; amount: number };
export const txnKey = (t: KeyedTxn) =>
  `${t.date}|${t.description.trim().toLowerCase()}|${t.amount}`;

/**
 * Drop incoming rows that already exist, counting repeats: if the DB has one
 * "Uber" for a day and the file has two, only one is new.
 */
export function splitDuplicates<T extends KeyedTxn>(existing: KeyedTxn[], incoming: T[]) {
  const seen = new Map<string, number>();
  for (const e of existing) seen.set(txnKey(e), (seen.get(txnKey(e)) ?? 0) + 1);
  const fresh: T[] = [];
  let duplicates = 0;
  for (const t of incoming) {
    const k = txnKey(t);
    const left = seen.get(k) ?? 0;
    if (left > 0) {
      seen.set(k, left - 1);
      duplicates++;
    } else fresh.push(t);
  }
  return { fresh, duplicates };
}



