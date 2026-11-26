import { useActionMutation, useActionQuery } from "@agent-native/core/client/hooks";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { ForestParallax } from "@/components/night/ForestParallax";
import "@/components/night/dashboard.css";

const CATEGORIES = [
  "income", "rent", "subscriptions", "infrastructure",
  "food", "transport", "insurance", "equipment", "other",
];

export function meta() {
  return [{ title: "CFO Copilot" }];
}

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

  const seed = useActionMutation("seed-demo-data");
  const resolve = useActionMutation("resolve-action");
  const update = useActionMutation("update-transaction");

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

  const txns = overview.data?.txns ?? [];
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
            <div className="nt-pill">Balance <b>${f?.balance ?? "…"}</b></div>
            <div className="nt-pill">Monthly net <b>${f?.monthlyNet ?? "…"}</b></div>
            <div className="nt-pill">
              {f ? (
                f.runwayDay === null ? (
                  <b style={{ color: "#7ff0c2" }}>Cash positive for 90 days</b>
                ) : (
                  <b style={{ color: "#ffb4c8" }}>Cash runs out in {f.runwayDay} days</b>
                )
              ) : (
                "…"
              )}
            </div>
            <div className="nt-pill">Risks to review <b>{pending.length}</b></div>
          </div>
        </header>

        <section className="nt-card">
          <span className="nt-ribbon">90-day forecast</span>
          <CashChart points={f?.points ?? []} />
        </section>

        <section className="nt-card">
          <span className="nt-ribbon">What if...</span>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16, marginBottom: 10 }}>
            <input type="checkbox" className="nt-range" checked={loseClientX} onChange={(e) => setLoseClientX(e.target.checked)} />
            I lose Client X
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 16 }}>
            Hire someone at <b>${hire}</b>/month
            <input type="range" className="nt-range" min={0} max={8000} step={500} value={hire} onChange={(e) => setHire(+e.target.value)} />
          </label>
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
          <span className="nt-ribbon">Transactions</span>
          <table className="nt-table">
            <tbody>
              {txns.map((t) => (
                <tr key={t.id}>
                  <td>{t.date}</td>
                  <td>{t.description}</td>
                  <td className={t.amount < 0 ? "nt-out" : "nt-in"}>{t.amount}</td>
                  <td>
                    <select
                      className="nt-select"
                      value={t.category}
                      onChange={(e) => update.mutate({ id: t.id, category: e.target.value })}
                    >
                      {[...new Set([...CATEGORIES, t.category])].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
