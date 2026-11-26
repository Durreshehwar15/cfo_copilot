import { describe, expect, it } from "vitest";

import {
  buildSeed,
  categorize,
  currentBalance,
  findRisks,
  forecast,
  parseAmount,
  parseCsv,
  parseDate,
  splitDuplicates,
  type Inv,
  type Txn,
} from "./finance.js";

// Fixed "today" so tests never depend on the real date.
const TODAY = new Date("2026-11-10T12:00:00Z");

describe("forecast", () => {
  it("averages the last 3 COMPLETE months, whatever day of the month it is", () => {
    const { txns } = buildSeed(TODAY);
    const early = forecast(txns, 90, {}, new Date("2026-11-01T12:00:00Z"));
    const late = forecast(txns, 90, {}, new Date("2026-11-28T12:00:00Z"));
    expect(early.monthlyNet).toBe(late.monthlyNet);
  });

  it("counts every client's real payments in the window (no dropped month)", () => {
    const txns: Txn[] = [8, 9, 10].map((m) => ({
      id: `t${m}`,
      date: `2026-${String(m).padStart(2, "0")}-01`,
      description: "Payment Acme Corp retainer",
      amount: 3000,
      category: "income",
      client: "Acme Corp",
    }));
    expect(forecast(txns, 90, {}, TODAY).monthlyNet).toBe(3000);
  });

  it("ignores one-off equipment purchases", () => {
    const { txns } = buildSeed(TODAY);
    const withLaptop = forecast(txns, 90, {}, TODAY).monthlyNet;
    const noLaptop = forecast(
      txns.filter((t) => t.category !== "equipment"),
      90,
      {},
      TODAY,
    ).monthlyNet;
    expect(withLaptop).toBe(noLaptop);
  });

  it("losing a client lowers monthly net by that client's average", () => {
    const { txns } = buildSeed(TODAY);
    const base = forecast(txns, 90, {}, TODAY).monthlyNet;
    const lost = forecast(txns, 90, { excludeClient: "Client X" }, TODAY).monthlyNet;
    expect(lost).toBeLessThan(base);
  });

  it("demo story: a big hire makes cash run out within 90 days", () => {
    const { txns } = buildSeed(TODAY);
    expect(forecast(txns, 90, {}, TODAY).runwayDay).toBeNull();
    const hired = forecast(txns, 90, { extraMonthlyCost: 8000 }, TODAY);
    expect(hired.runwayDay).not.toBeNull();
    expect(hired.runwayDay!).toBeLessThanOrEqual(90);
  });
});

describe("findRisks", () => {
  it("flags the overdue invoice with a title that is stable from day to day", () => {
    const { txns, invoices } = buildSeed(TODAY);
    const day1 = findRisks(txns, invoices, TODAY).filter((r) => r.kind === "reminder");
    const day2 = findRisks(txns, invoices, new Date("2026-11-11T12:00:00Z")).filter(
      (r) => r.kind === "reminder",
    );
    expect(day1).toHaveLength(1);
    expect(day2[0]!.title).toBe(day1[0]!.title);
  });

  it("does not flag paid or not-yet-due invoices", () => {
    const invoices: Inv[] = [
      { id: "a", client: "A", amount: 100, dueDate: "2026-10-01", status: "paid" },
      { id: "b", client: "B", amount: 100, dueDate: "2026-12-01", status: "unpaid" },
    ];
    expect(findRisks([], invoices, TODAY)).toHaveLength(0);
  });

  it("flags the MacBook as an unusual expense", () => {
    const { txns, invoices } = buildSeed(TODAY);
    const spikes = findRisks(txns, invoices, TODAY).filter((r) => r.kind === "review_spike");
    expect(spikes).toHaveLength(1);
    expect(spikes[0]!.title).toContain("MacBook");
  });

  it("does not flag regular rent as a spike", () => {
    const { txns, invoices } = buildSeed(TODAY);
    const titles = findRisks(txns, invoices, TODAY).map((r) => r.title);
    expect(titles.some((t) => t.includes("Rent"))).toBe(false);
  });

  it("flags overlapping subscriptions", () => {
    const { txns, invoices } = buildSeed(TODAY);
    const titles = findRisks(txns, invoices, TODAY).map((r) => r.title);
    expect(titles.some((t) => t.includes("notion + coda"))).toBe(true);
    expect(titles.some((t) => t.includes("figma + canva"))).toBe(true);
  });
});

describe("categorize / balance / seed", () => {
  it("categorizes known descriptions", () => {
    expect(categorize("Notion subscription")).toBe("subscriptions");
    expect(categorize("Owner draw transfer")).toBe("owner draw");
    expect(categorize("Something unknown")).toBe("other");
  });

  it("current balance = opening balance + all transactions", () => {
    const { txns } = buildSeed(TODAY);
    expect(currentBalance(txns)).toBe(6000 + txns.reduce((s, t) => s + t.amount, 0));
  });

  it("seed dates are valid ISO dates", () => {
    const { txns } = buildSeed(TODAY);
    for (const t of txns) expect(t.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("categorize with amount", () => {
  it("never treats an outgoing 'payment' as income", () => {
    expect(categorize("Payment to contractor", -500)).toBe("other");
    expect(categorize("Payment Acme Corp", 4000)).toBe("income");
  });
  it("treats unknown positive amounts as income", () => {
    expect(categorize("Mystery deposit", 250)).toBe("income");
  });
  it("puts food delivery under food, not transport", () => {
    expect(categorize("Uber Eats order", -30)).toBe("food");
    expect(categorize("Uber ride", -12)).toBe("transport");
  });
});

describe("parseDate / parseAmount", () => {
  it("accepts ISO and day-first dates, rejects impossible ones", () => {
    expect(parseDate("2026-03-05")).toBe("2026-03-05");
    expect(parseDate("05/03/2026")).toBe("2026-03-05");
    expect(parseDate("31-12-2026")).toBe("2026-12-31");
    expect(parseDate("2026-02-30")).toBeNull();
    expect(parseDate("not a date")).toBeNull();
  });
  it("parses common money formats", () => {
    expect(parseAmount("$1,200.50")).toBe(1200.5);
    expect(parseAmount("(1,200)")).toBe(-1200);
    expect(parseAmount("-\u20b91,00,000")).toBe(-100000);
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
});

describe("parseCsv", () => {
  it("parses amount-style CSV with quoted commas, CRLF and a BOM", () => {
    const csv = '\uFEFFDate,Description,Amount,Client\r\n2026-10-01,"Retainer, Acme",4000,Acme Corp\r\n2026-10-03,Rent,-1200,\r\n';
    const r = parseCsv(csv);
    expect(r.totalErrors).toBe(0);
    expect(r.rows).toHaveLength(2);
    expect(r.rows[0]!.description).toBe("Retainer, Acme");
    expect(r.rows[0]!.client).toBe("Acme Corp");
    expect(r.rows[1]!.amount).toBe(-1200);
  });

  it("parses bank-style withdrawal/deposit columns with day-first dates", () => {
    const csv = "Date,Narration,Withdrawal Amt.,Deposit Amt.\n05/10/2026,UPI Swiggy,450,\n06/10/2026,Client payment,,25000.40\n";
    const r = parseCsv(csv);
    expect(r.rows.map((x) => x.amount)).toEqual([-450, 25000]);
    expect(r.rows[0]!.date).toBe("2026-10-05");
  });

  it("supports semicolon-separated files", () => {
    const r = parseCsv("date;description;amount\n2026-10-01;Coffee;-4\n");
    expect(r.rows).toHaveLength(1);
  });

  it("imports good rows and reports bad ones with row numbers", () => {
    const csv = "date,description,amount\n2026-10-01,Good,10\nbad-date,Oops,5\n2026-10-02,,5\n2026-10-03,Zero,0\n2026-10-04,NaN,abc\n";
    const r = parseCsv(csv);
    expect(r.rows).toHaveLength(1);
    expect(r.totalErrors).toBe(4);
    expect(r.errors[0]!).toContain("Row 3");
  });

  it("explains missing columns instead of importing garbage", () => {
    const r = parseCsv("foo,bar\n1,2\n");
    expect(r.rows).toHaveLength(0);
    expect(r.errors[0]!).toContain("Couldn't find the needed columns");
  });
});

describe("splitDuplicates", () => {
  const row = (d: string, desc: string, amount: number) => ({ date: d, description: desc, amount });
  it("re-importing the same rows adds nothing", () => {
    const rows = [row("2026-10-01", "Uber", -10), row("2026-10-02", "Rent", -1200)];
    const r = splitDuplicates(rows, rows);
    expect(r.fresh).toHaveLength(0);
    expect(r.duplicates).toBe(2);
  });
  it("keeps genuine same-day repeats when the DB is empty", () => {
    const rows = [row("2026-10-01", "Uber", -10), row("2026-10-01", "uber ", -10)];
    expect(splitDuplicates([], rows).fresh).toHaveLength(2);
  });
  it("counts repeats: DB has one, file has two -> one is new", () => {
    const rows = [row("2026-10-01", "Uber", -10), row("2026-10-01", "Uber", -10)];
    const r = splitDuplicates([row("2026-10-01", "Uber", -10)], rows);
    expect(r.fresh).toHaveLength(1);
    expect(r.duplicates).toBe(1);
  });
});
