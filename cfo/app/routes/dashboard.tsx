import { useActionMutation, useActionQuery } from "@agent-native/core/client/hooks";
import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router";

import { ForestParallax } from "@/components/night/ForestParallax";
import { AddData } from "@/components/AddData";
import "@/components/night/dashboard.css";

const CATEGORIES = [
  "income", "rent", "subscriptions", "infrastructure",
  "food", "transport", "insurance", "equipment", "other",
];

export function meta() {
  return [{ title: "CFO Copilot" }];
}

type GroupBy = "none" | "day" | "week" | "month";
type SortKey = "date" | "name" | "amount";
type Tx = { id: string | number; date: string; description: string; amount: number; category: string };

const fmtDate = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(d);
const parseDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
};

/** Which group a transaction belongs to: a sortable key and a readable label. */
function groupOf(date: string, by: GroupBy): { key: string; label: string } {
  const d = parseDay(date);
  if (by === "day") return { key: date, label: fmtDate(d, { weekday: "long", month: "short", day: "numeric", year: "numeric" }) };
  if (by === "month") return { key: date.slice(0, 7), label: fmtDate(d, { month: "long", year: "numeric" }) };
  // week: Monday to Sunday
  const start = new Date(d);
  start.setUTCDate(start.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return {
    key: start.toISOString().slice(0, 10),
    label: `${fmtDate(start, { month: "short", day: "numeric" })} to ${fmtDate(end, { month: "short", day: "numeric", year: "numeric" })}`,
  };
}

const usd = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US")}`;

const money = (v: number) => (v < 0 ? `-$${Math.abs(v)}` : `$${v}`);

function CashChart({ points }: { points: { day: number; balance: number }[] }) {
  const W = 800;
  const H = 260;
  const P = { l: 64, r: 16, t: 24, b: 34 };
  if (points.length < 2) return <div style={{ height: H }} />;

  // 16 evenly spaced bars across the forecast (about one every 6 days)
  const N = Math.min(16, points.length);
  const bars = Array.from(
    { length: N },
    (_, i) => points[Math.round((i * (points.length - 1)) / (N - 1))]!,
  );
  const values = bars.map((b) => b.balance);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const y = (v: number) => P.t + (1 - (v - min) / span) * (H - P.t - P.b);
  const slot = (W - P.l - P.r) / N;
  const bw = slot * 0.62;
  const x = (i: number) => P.l + slot * i + (slot - bw) / 2;
  const zero = y(0);
  const lbl = { fontSize: 13, fill: "#dbe8ff", fillOpacity: 0.65 } as const;
  const lastIdx = N - 1;
  const last = bars[lastIdx]!;
  const ticks = [max, ...(min < 0 ? [min] : [])];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: H }} role="img" aria-label="Cash balance forecast">
      <defs>
        <linearGradient id="barfill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#bfe8ff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#4f9cf0" stopOpacity="0.75" />
        </linearGradient>
      </defs>

      {/* guide lines + y labels */}
      {ticks.map((v) => (
        <g key={v}>
          <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#7cc6ff" strokeOpacity={0.12} />
          <text x={P.l - 8} y={y(v) + 4} textAnchor="end" {...lbl}>{money(v)}</text>
        </g>
      ))}
      <line x1={P.l} x2={W - P.r} y1={zero} y2={zero} stroke="#7cc6ff" strokeOpacity={0.4} />
      <text x={P.l - 8} y={zero + 4} textAnchor="end" {...lbl}>$0</text>

      {/* bars */}
      {bars.map((b, i) => {
        const top = b.balance >= 0 ? y(b.balance) : zero;
        const h = Math.max(2, Math.abs(y(b.balance) - zero));
        return (
          <rect
            key={b.day}
            x={x(i)}
            y={top}
            width={bw}
            height={h}
            rx={3}
            fill={b.balance >= 0 ? "url(#barfill)" : "#ffb4c8"}
          >
            <title>{`Day ${b.day}: ${money(b.balance)}`}</title>
          </rect>
        );
      })}

      {/* value on the last bar */}
      <text x={x(lastIdx) + bw} y={y(Math.max(last.balance, 0)) - 8} textAnchor="end" fontSize="14" fill="#fff">
        {money(last.balance)}
      </text>

      {/* x labels: today, +30, +60, +90 */}
      {bars.map((b, i) =>
        i % 5 === 0 ? (
          <text
            key={`l${b.day}`}
            x={x(i) + bw / 2}
            y={H - 8}
            textAnchor={i === 0 ? "start" : i === lastIdx ? "end" : "middle"}
            {...lbl}
          >
            {i === 0 ? "today" : `+${b.day} days`}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/* ---------- Page ---------- */

export default function DashboardRoute() {
  const [loseClientX, setLoseClientX] = useState(false);
  const [hire, setHire] = useState(0);
  // Invoice management state
  const [invoiceClient, setInvoiceClient] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [invoiceDueDate, setInvoiceDueDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [editInvoiceClient, setEditInvoiceClient] = useState("");
  const [editInvoiceAmount, setEditInvoiceAmount] = useState("");
  const [editInvoiceDueDate, setEditInvoiceDueDate] = useState("");

  const seed = useActionMutation("seed-demo-data");
  const resolve = useActionMutation("resolve-action");
  const update = useActionMutation("update-transaction");
  const addInvoice = useActionMutation("add-invoice", {
    resources: ["invoices"],
    onSuccess: () => {
      setInvoiceClient("");
      setInvoiceAmount("");
    },
  });

  const updateInvoice = useActionMutation("update-invoice", {
    resources: ["invoices"],
  });

  const deleteInvoice = useActionMutation("delete-invoice", {
    resources: ["invoices"],
  });

  // Load demo data once (does nothing if it already exists).
  useEffect(() => {
    seed.mutate({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const overview = useActionQuery("get-overview", {});
  const fc = useActionQuery("forecast-cash", {
    excludeClient: loseClientX ? "Client X" : undefined,
    extraMonthlyCost: hire || undefined,
  });

  // Forecast with no what-if applied, so we can show the difference.
  const base = useActionQuery("forecast-cash", {});

  const txns = overview.data?.txns ?? [];
  const invoices = overview.data?.invoices ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const outstanding = invoices.reduce(
    (sum, invoice) => sum + (invoice.status === "unpaid" ? invoice.amount : 0),
    0,
  );

  // Transactions: search, group (day / week / month) and sort
  const [query, setQuery] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [dir, setDir] = useState<"asc" | "desc">("desc");

  const shown = (() => {
    const q = query.trim().toLowerCase();
    const filtered = (txns as Tx[]).filter(
      (t) =>
        !q ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.date.includes(q) ||
        String(t.amount).includes(q),
    );
    const sign = dir === "asc" ? 1 : -1;
    const cmp = (a: Tx, b: Tx) => {
      const r =
        sortKey === "name"
          ? a.description.localeCompare(b.description, undefined, { sensitivity: "base" })
          : sortKey === "amount"
            ? a.amount - b.amount
            : a.date.localeCompare(b.date);
      return r !== 0 ? sign * r : String(a.id).localeCompare(String(b.id));
    };
    const rows = [...filtered].sort(cmp);
    if (groupBy === "none") return { count: rows.length, groups: [{ key: "all", label: "", rows, total: 0 }] };
    const map = new Map<string, { key: string; label: string; rows: Tx[]; total: number }>();
    for (const t of rows) {
      const g = groupOf(t.date, groupBy);
      const cur = map.get(g.key) ?? { ...g, rows: [], total: 0 };
      cur.rows.push(t);
      cur.total += t.amount;
      map.set(g.key, cur);
    }
    // groups follow the date direction when sorting by date, otherwise newest first
    const groupSign = sortKey === "date" ? sign : -1;
    const groups = [...map.values()].sort((a, b) => groupSign * a.key.localeCompare(b.key));
    return { count: rows.length, groups };
  })();
  const pending = (overview.data?.proposed ?? []).filter((p) => p.status === "pending");
  const f = fc.data;

  return (
    <div className="nt-root nt-dash">
      <ForestParallax variant="soft" />

      <div className="nt-content nt-wrap">
        <header>
          <div style={{ display: "flex", alignItems: "center" }}>
            <h1 className="nt-title" style={{ margin: 0 }}>CFO Copilot</h1>
            <Link to="/welcome" className="nt-btn" style={{ marginLeft: "auto" }}>Home</Link>
          </div>
          <div className="nt-pills">
            <div className="nt-pill">Balance <b>${f?.balance ?? "â€¦"}</b></div>
            <div className="nt-pill">Monthly net <b>${f?.monthlyNet ?? "â€¦"}</b></div>
            <div className="nt-pill">
              {f ? (
                f.runwayDay === null ? (
                  <b style={{ color: "#7ff0c2" }}>Cash positive for 90 days</b>
                ) : (
                  <b style={{ color: "#ffb4c8" }}>Cash runs out in {f.runwayDay} days</b>
                )
              ) : (
                "â€¦"
              )}
            </div>
            <div className="nt-pill">Risks to review <b>{pending.length}</b></div>
          </div>
        </header>

        <AddData />

        <section className="nt-card">
          <span className="nt-ribbon">90-day forecast</span>
          <CashChart points={f?.points ?? []} />
        </section>

        <section className="nt-card">
          <span className="nt-ribbon">What if...</span>

          <div className="nt-wi">
            {/* 1. lose a client */}
            <div className="nt-wi-row">
              <div>
                <div className="nt-wi-title">I lose Client X</div>
                <div className="nt-wi-sub">Take their income and open invoices out of the forecast.</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={loseClientX}
                aria-label="I lose Client X"
                className="nt-switch"
                onClick={() => setLoseClientX((v) => !v)}
              >
                <span />
              </button>
            </div>

            {/* 2. hire someone */}
            <div className="nt-wi-row nt-wi-stack">
              <div className="nt-wi-head">
                <div>
                  <div className="nt-wi-title">Hire someone</div>
                  <div className="nt-wi-sub">Add a new monthly cost.</div>
                </div>
                <div className="nt-wi-value">
                  {usd(hire)}
                  <span>per month</span>
                </div>
              </div>
              <input
                type="range"
                className="nt-slider"
                aria-label="Monthly cost of a new hire"
                min={0}
                max={8000}
                step={500}
                value={hire}
                style={{ "--pct": `${(hire / 8000) * 100}%` } as React.CSSProperties}
                onChange={(e) => setHire(+e.target.value)}
              />
              <div className="nt-wi-scale">
                <span>$0</span>
                <span>$4,000</span>
                <span>$8,000</span>
              </div>
            </div>

            {/* 3. what it does to the forecast */}
            {(() => {
              const end = f?.points?.[f.points.length - 1]?.balance;
              const start = base.data?.points?.[base.data.points.length - 1]?.balance;
              const delta = end !== undefined && start !== undefined ? end - start : undefined;
              const changed = loseClientX || hire > 0;
              return (
                <div className="nt-wi-result">
                  <div className="nt-wi-stat">
                    <span>Balance in 90 days</span>
                    <b>{end === undefined ? "â€¦" : usd(end)}</b>
                  </div>
                  <div className="nt-wi-stat">
                    <span>Change from today's plan</span>
                    <b className={delta === undefined || delta === 0 ? "" : delta < 0 ? "nt-out" : "nt-in"}>
                      {delta === undefined ? "â€¦" : delta === 0 ? "No change" : `${delta > 0 ? "+" : ""}${usd(delta)}`}
                    </b>
                  </div>
                  <div className="nt-wi-stat">
                    <span>Cash outlook</span>
                    <b className={f?.runwayDay === null ? "nt-in" : f ? "nt-out" : ""}>
                      {!f ? "â€¦" : f.runwayDay === null ? "Safe for 90 days" : `Runs out in ${f.runwayDay} days`}
                    </b>
                  </div>
                  <button
                    type="button"
                    className="nt-btn nt-wi-reset"
                    disabled={!changed}
                    onClick={() => {
                      setLoseClientX(false);
                      setHire(0);
                    }}
                  >
                    Reset
                  </button>
                </div>
              );
            })()}
          </div>
        </section>

        <section className="nt-card">
          <span className="nt-ribbon">Action queue ({pending.length})</span>
          {pending.length === 0 && <p style={{ fontSize: 15, opacity: 0.7 }}>Nothing waiting for approval</p>}
          {pending.map((p) => (
            <div key={p.id} className="nt-risk">
              <div style={{ fontWeight: 700, color: "#fff" }}>{p.title}</div>
              <div style={{ fontSize: 15, opacity: 0.8 }}>{p.detail}</div>
              {p.draft && <pre className="nt-draft">{p.draft}</pre>}
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="nt-btn nt-btn-solid" onClick={() => resolve.mutate({ id: p.id, decision: "approved" })}>Approve</button>
                <button className="nt-btn" onClick={() => resolve.mutate({ id: p.id, decision: "rejected" })}>Reject</button>
              </div>
            </div>
          ))}
        </section>

        <section className="nt-card">
          <span className="nt-ribbon">Invoice Management</span>

          <div className="nt-pills">
            <div className="nt-pill">
              Total invoices <b>{invoices.length}</b>
            </div>
            <div className="nt-pill">
              Outstanding <b>{usd(outstanding)}</b>
            </div>
            <div className="nt-pill">
              Overdue <b>{invoices.filter((i) => i.status === "unpaid" && i.dueDate < today).length}</b>
            </div>
          </div>

          <form
            className="nt-tx-controls"
            onSubmit={(event) => {
              event.preventDefault();
              if (!invoiceClient.trim() || Number(invoiceAmount) <= 0 || !invoiceDueDate) return;

              addInvoice.mutate({
                client: invoiceClient.trim(),
                amount: Number(invoiceAmount),
                dueDate: invoiceDueDate,
              });
            }}
          >
            <div className="nt-tx-row">
              <div className="nt-tx-field">
                <label htmlFor="invoice-client">Client</label>
                <input
                  id="invoice-client"
                  className="nt-search"
                  value={invoiceClient}
                  onChange={(e) => setInvoiceClient(e.target.value)}
                  placeholder="Client name"
                  required
                  maxLength={100}
                />
              </div>

              <div className="nt-tx-field">
                <label htmlFor="invoice-amount">Amount ($)</label>
                <input
                  id="invoice-amount"
                  className="nt-search"
                  type="number"
                  min="1"
                  step="1"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(e.target.value)}
                  placeholder="Amount"
                  required
                />
              </div>

              <div className="nt-tx-field">
                <label htmlFor="invoice-due-date">Due date</label>
                <input
                  id="invoice-due-date"
                  className="nt-search"
                  type="date"
                  value={invoiceDueDate}
                  onChange={(e) => setInvoiceDueDate(e.target.value)}
                  required
                />
              </div>

              <button
                className="nt-btn nt-btn-solid"
                type="submit"
                disabled={addInvoice.isPending}
              >
                {addInvoice.isPending ? "Adding..." : "Add invoice"}
              </button>
            </div>
          </form>

          <table className="nt-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Amount</th>
                <th>Due date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="nt-tx-empty">
                    No invoices yet. Add your first invoice above.
                  </td>
                </tr>
              )}

              {invoices.map((invoice) => {
                const overdue = invoice.status === "unpaid" && invoice.dueDate < today;
                const editing = editingInvoiceId === invoice.id;

                return (
                  <tr key={invoice.id}>
                    <td>
                      {editing ? (
                        <input
                          className="nt-search"
                          value={editInvoiceClient}
                          onChange={(e) => setEditInvoiceClient(e.target.value)}
                          aria-label="Edit invoice client"
                          required
                        />
                      ) : invoice.client}
                    </td>

                    <td>
                      {editing ? (
                        <input
                          className="nt-search"
                          type="number"
                          min="1"
                          step="1"
                          value={editInvoiceAmount}
                          onChange={(e) => setEditInvoiceAmount(e.target.value)}
                          aria-label="Edit invoice amount"
                          required
                        />
                      ) : usd(invoice.amount)}
                    </td>

                    <td>
                      {editing ? (
                        <input
                          className="nt-search"
                          type="date"
                          value={editInvoiceDueDate}
                          onChange={(e) => setEditInvoiceDueDate(e.target.value)}
                          aria-label="Edit invoice due date"
                          required
                        />
                      ) : invoice.dueDate}
                    </td>

                    <td className={overdue ? "nt-out" : invoice.status === "paid" ? "nt-in" : ""}>
                      {overdue ? "OVERDUE" : invoice.status.toUpperCase()}
                    </td>

                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {editing ? (
                          <>
                            <button
                              type="button"
                              className="nt-btn nt-btn-solid"
                              disabled={
                                updateInvoice.isPending ||
                                !editInvoiceClient.trim() ||
                                Number(editInvoiceAmount) <= 0 ||
                                !editInvoiceDueDate
                              }
                              onClick={() => {
                                updateInvoice.mutate(
                                  {
                                    id: invoice.id,
                                    client: editInvoiceClient.trim(),
                                    amount: Number(editInvoiceAmount),
                                    dueDate: editInvoiceDueDate,
                                  },
                                  {
                                    onSuccess: () => setEditingInvoiceId(null),
                                  },
                                );
                              }}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="nt-btn"
                              onClick={() => setEditingInvoiceId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="nt-btn"
                              onClick={() => {
                                setEditingInvoiceId(invoice.id);
                                setEditInvoiceClient(invoice.client);
                                setEditInvoiceAmount(String(invoice.amount));
                                setEditInvoiceDueDate(invoice.dueDate);
                              }}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="nt-btn"
                              disabled={updateInvoice.isPending}
                              onClick={() =>
                                updateInvoice.mutate({
                                  id: invoice.id,
                                  status: invoice.status === "paid" ? "unpaid" : "paid",
                                })
                              }
                            >
                              {invoice.status === "paid" ? "Mark unpaid" : "Mark paid"}
                            </button>

                            <button
                              type="button"
                              className="nt-btn"
                              disabled={deleteInvoice.isPending}
                              onClick={() => {
                                if (window.confirm(`Delete the invoice for ${invoice.client}?`)) {
                                  deleteInvoice.mutate({ id: invoice.id });
                                }
                              }}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <section className="nt-card">
          <span className="nt-ribbon">Transactions</span>

          <div className="nt-tx-controls">
            <input
              type="search"
              className="nt-search"
              placeholder="Search by name, category, date or amount"
              aria-label="Search transactions"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="nt-tx-row">
              <div className="nt-tx-field">
                <span>Show by</span>
                <div className="nt-seg" role="group" aria-label="Group transactions">
                  {(["none", "day", "week", "month"] as GroupBy[]).map((g) => (
                    <button key={g} type="button" aria-pressed={groupBy === g} onClick={() => setGroupBy(g)}>
                      {g === "none" ? "All" : g[0]!.toUpperCase() + g.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="nt-tx-field">
                <span>Sort by</span>
                <select
                  className="nt-select"
                  aria-label="Sort transactions by"
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                >
                  <option value="date">Date</option>
                  <option value="name">Name</option>
                  <option value="amount">Amount</option>
                </select>
                <div className="nt-seg" role="group" aria-label="Sort direction">
                  <button type="button" aria-pressed={dir === "asc"} onClick={() => setDir("asc")}>Ascending</button>
                  <button type="button" aria-pressed={dir === "desc"} onClick={() => setDir("desc")}>Descending</button>
                </div>
              </div>
            </div>
            <div className="nt-tx-count">
              Showing {shown.count} of {txns.length} transactions
            </div>
          </div>

          <table className="nt-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Name</th>
                <th>Amount</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              {shown.count === 0 && (
                <tr>
                  <td colSpan={4} className="nt-tx-empty">No transactions match your search.</td>
                </tr>
              )}
              {shown.groups.map((g) => (
                <Fragment key={g.key}>
                  {groupBy !== "none" && (
                    <tr className="nt-grp">
                      <td colSpan={2}>
                        {g.label} <span>{g.rows.length} {g.rows.length === 1 ? "transaction" : "transactions"}</span>
                      </td>
                      <td colSpan={2} className={g.total < 0 ? "nt-out" : "nt-in"}>
                        Net {g.total > 0 ? "+" : ""}{usd(g.total)}
                      </td>
                    </tr>
                  )}
                  {g.rows.map((t) => (
                    <tr key={t.id}>
                      <td>{t.date}</td>
                      <td>{t.description}</td>
                      <td className={t.amount < 0 ? "nt-out" : "nt-in"}>{t.amount}</td>
                      <td>
                        <select
                          className="nt-select"
                          value={t.category}
                          onChange={(e) => update.mutate({ id: t.id as never, category: e.target.value })}
                        >
                          {[...new Set([...CATEGORIES, t.category])].map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}



