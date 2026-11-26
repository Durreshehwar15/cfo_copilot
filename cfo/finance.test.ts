import { describe, expect, it } from "vitest";

import {
  buildSeed,
  categorize,
  currentBalance,
  findRisks,
  forecast,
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
