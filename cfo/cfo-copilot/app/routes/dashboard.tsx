import { useActionMutation, useActionQuery } from "@agent-native/core/client/hooks";
import { useEffect, useState } from "react";

const CATEGORIES = [
  "income", "rent", "subscriptions", "infrastructure",
  "food", "transport", "insurance", "equipment", "other",
];

export function meta() {
  return [{ title: "CFO Copilot" }];
}

/* ---------- Starry sky theme ---------- */

// Fixed pseudo-random star positions (same on server and browser).
const STARS = Array.from({ length: 80 }, (_, i) => ({
  left: (i * 37.7) % 100,
  top: (i * 53.3) % 100,
  size: 1 + (i % 3),
  delay: (i * 0.37) % 4,
  dur: 2 + (i % 5),
}));

const SHOOTERS = [
  { top: "8%", left: "12%", delay: "0s" },
  { top: "22%", left: "58%", delay: "5s" },
  { top: "40%", left: "30%", delay: "9s" },
];

const CSS = `
.sky-root{position:relative;min-height:100%;overflow:hidden;color:#d9d4ff;
  background:linear-gradient(180deg,#17132b 0%,#211d4a 55%,#2d2b63 100%);}
.sky-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.sky-star{position:absolute;border-radius:50%;background:#e4defe;animation:sky-twinkle ease-in-out infinite}
@keyframes sky-twinkle{0%,100%{opacity:.15;transform:scale(.8)}50%{opacity:.95;transform:scale(1.25)}}
.sky-shooter{position:absolute;width:130px;height:2px;border-radius:2px;opacity:0;
  background:linear-gradient(90deg,rgba(232,121,249,0),#e879f9);
  animation:sky-shoot 14s linear infinite}
@keyframes sky-shoot{
  0%{opacity:0;transform:translate(0,0) rotate(28deg)}
  3%{opacity:1}
  14%{opacity:0;transform:translate(420px,225px) rotate(28deg)}
  100%{opacity:0;transform:translate(420px,225px) rotate(28deg)}}
.sky-planet{position:absolute;border-radius:50%;
  background:radial-gradient(circle at 30% 30%,#5a58a8,#1f1c3f 70%);
  animation:sky-float 9s ease-in-out infinite alternate}
@keyframes sky-float{from{transform:translateY(-12px)}to{transform:translateY(14px)}}
.sky-clouds{position:absolute;left:-5%;bottom:-60px;width:110%;height:260px;
  background:
   radial-gradient(ellipse at 15% 100%,rgba(88,86,170,.40),transparent 55%),
   radial-gradient(ellipse at 45% 100%,rgba(70,68,150,.45),transparent 60%),
   radial-gradient(ellipse at 80% 100%,rgba(96,92,184,.35),transparent 55%);
  animation:sky-drift 16s ease-in-out infinite alternate}
@keyframes sky-drift{from{transform:translateX(-2.5%)}to{transform:translateX(2.5%)}}

.sky-content{position:relative;z-index:2;max-width:960px;margin:0 auto;padding:28px 20px 60px}
.sky-title{font-weight:900;letter-spacing:.06em;font-size:34px;color:#a99bff;text-transform:uppercase;line-height:1}
.sky-sub{font-family:'Brush Script MT','Segoe Script',cursive;font-size:22px;color:#c9c0ff;margin-left:6px}
.sky-diamond{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;
  border:2px solid #a99bff;transform:rotate(45deg);border-radius:6px;margin-right:12px}
.sky-diamond span{transform:rotate(-45deg);font-size:12px;color:#a99bff}
.sky-pills{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 22px}
.sky-pill{display:flex;align-items:center;gap:8px;padding:7px 16px;border-radius:999px;
  border:1.5px solid rgba(169,155,255,.75);background:rgba(23,19,43,.65);font-size:13px}
.sky-pill b{color:#fff}
.sky-card{border:2px solid rgba(169,155,255,.65);border-radius:22px;padding:18px;margin-bottom:18px;
  background:rgba(20,17,38,.72);backdrop-filter:blur(6px);box-shadow:0 0 28px rgba(139,124,246,.12)}
.sky-ribbon{display:inline-block;margin-bottom:12px;padding:5px 26px;font-size:12px;font-weight:800;
  letter-spacing:.1em;text-transform:uppercase;color:#1a1633;background:#a99bff;
  clip-path:polygon(0 0,100% 0,calc(100% - 10px) 50%,100% 100%,0 100%,10px 50%)}
.sky-btn{padding:5px 18px;border-radius:999px;font-size:13px;font-weight:600;cursor:pointer;
  border:1.5px solid #a99bff;background:transparent;color:#d9d4ff;transition:.15s}
.sky-btn:hover{background:rgba(169,155,255,.18)}
.sky-btn-solid{background:#a99bff;color:#1a1633}
.sky-btn-solid:hover{background:#c4b9ff}
.sky-risk{border:1.5px solid rgba(249,168,212,.55);border-radius:16px;padding:12px 14px;margin-bottom:10px;
  background:rgba(40,24,60,.55)}
.sky-draft{white-space:pre-wrap;font-size:12px;margin:8px 0;padding:10px;border-radius:12px;background:rgba(0,0,0,.3)}
.sky-select{background:#17132b;color:#d9d4ff;border:1.5px solid rgba(169,155,255,.6);border-radius:999px;padding:2px 10px;font-size:12px}
.sky-table{width:100%;font-size:13px;border-collapse:collapse}
.sky-table td{padding:6px 8px;border-top:1px solid rgba(169,155,255,.18)}
.sky-in{color:#86efac}.sky-out{color:#f9a8d4}
.sky-range{accent-color:#a99bff}
@media (prefers-reduced-motion:reduce){.sky-star,.sky-shooter,.sky-planet,.sky-clouds{animation:none}}
`;

function StarryBackground() {
  return (
    <div className="sky-layer" aria-hidden="true">
      {STARS.map((s, i) => (
        <span
          key={i}
          className="sky-star"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}
      {SHOOTERS.map((s, i) => (
        <span key={i} className="sky-shooter" style={{ top: s.top, left: s.left, animationDelay: s.delay }} />
      ))}
      <span className="sky-planet" style={{ width: 90, height: 90, top: "9%", left: "8%" }} />
      <span className="sky-planet" style={{ width: 54, height: 54, top: "20%", right: "9%", animationDelay: "-4s" }} />
      <div className="sky-clouds" />
    </div>
  );
}

function CashChart({ points }: { points: { day: number; balance: number }[] }) {
  const W = 800;
  const H = 240;
  const P = { l: 56, r: 16, t: 16, b: 28 };
  if (points.length < 2) return <div style={{ height: 240 }} />;

  const values = points.map((p) => p.balance);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const maxDay = points[points.length - 1]!.day || 1;
  const x = (d: number) => P.l + (d / maxDay) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - min) / span) * (H - P.t - P.b);
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.day).toFixed(1)},${y(p.balance).toFixed(1)}`)
    .join(" ");
  const last = points[points.length - 1]!;
  const lbl = { fontSize: 11, fill: "#d9d4ff", fillOpacity: 0.65 } as const;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: 240 }} role="img" aria-label="Cash balance forecast">
      <defs>
        <linearGradient id="skyfill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#a99bff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#a99bff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={P.l} x2={W - P.r} y1={y(0)} y2={y(0)} stroke="#a99bff" strokeOpacity={0.4} strokeDasharray="3 6" />
      <text x={P.l - 8} y={y(max) + 4} textAnchor="end" {...lbl}>${max}</text>
      <text x={P.l - 8} y={y(0) + 4} textAnchor="end" {...lbl}>$0</text>
      {min < 0 && <text x={P.l - 8} y={y(min) + 4} textAnchor="end" {...lbl}>${min}</text>}
      <path d={`${path} L${x(last.day)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#skyfill)" />
      <path d={path} fill="none" stroke="#c4b9ff" strokeWidth={2.5} strokeLinejoin="round" />
      <text x={x(last.day)} y={y(last.balance) + 5} textAnchor="middle" fontSize="16" fill="#f0abfc">★</text>
      <text x={x(last.day) - 12} y={y(last.balance) - 8} textAnchor="end" fontSize="12" fill="#fff">${last.balance}</text>
      <text x={P.l} y={H - 8} {...lbl}>today</text>
      <text x={W - P.r} y={H - 8} textAnchor="end" {...lbl}>+{maxDay} days</text>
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
    <div className="sky-root">
      <style>{CSS}</style>
      <StarryBackground />

      <div className="sky-content">
        <header>
          <div style={{ display: "flex", alignItems: "center" }}>
            <span className="sky-diamond"><span>★</span></span>
            <h1 className="sky-title">CFO Copilot</h1>
            <span className="sky-sub">cash flow</span>
          </div>
          <div className="sky-pills">
            <div className="sky-pill">♥ Balance <b>${f?.balance ?? "…"}</b></div>
            <div className="sky-pill">✦ Monthly net <b>${f?.monthlyNet ?? "…"}</b></div>
            <div className="sky-pill">
              ☾{" "}
              {f ? (
                f.runwayDay === null ? (
                  <b style={{ color: "#86efac" }}>Cash positive for 90 days</b>
                ) : (
                  <b style={{ color: "#f9a8d4" }}>Cash runs out in {f.runwayDay} days</b>
                )
              ) : (
                "…"
              )}
            </div>
            <div className="sky-pill">⚑ Risks to review <b>{pending.length}</b></div>
          </div>
        </header>

        <section className="sky-card">
          <span className="sky-ribbon">90-day forecast</span>
          <CashChart points={f?.points ?? []} />
        </section>

        <section className="sky-card">
          <span className="sky-ribbon">What if...</span>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, marginBottom: 10 }}>
            <input type="checkbox" className="sky-range" checked={loseClientX} onChange={(e) => setLoseClientX(e.target.checked)} />
            I lose Client X
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}>
            Hire someone at <b>${hire}</b>/month
            <input type="range" className="sky-range" min={0} max={8000} step={500} value={hire} onChange={(e) => setHire(+e.target.value)} />
          </label>
        </section>

        <section className="sky-card">
          <span className="sky-ribbon">Action queue ({pending.length})</span>
          {pending.length === 0 && <p style={{ fontSize: 13, opacity: 0.7 }}>Nothing waiting for approval ✦</p>}
          {pending.map((p) => (
            <div key={p.id} className="sky-risk">
              <div style={{ fontWeight: 700, color: "#fff" }}>{p.title}</div>
              <div style={{ fontSize: 13, opacity: 0.8 }}>{p.detail}</div>
              {p.draft && <pre className="sky-draft">{p.draft}</pre>}
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="sky-btn sky-btn-solid" onClick={() => resolve.mutate({ id: p.id, decision: "approved" })}>Approve</button>
                <button className="sky-btn" onClick={() => resolve.mutate({ id: p.id, decision: "rejected" })}>Reject</button>
              </div>
            </div>
          ))}
        </section>

        <section className="sky-card">
          <span className="sky-ribbon">Transactions</span>
          <table className="sky-table">
            <tbody>
              {txns.map((t) => (
                <tr key={t.id}>
                  <td>{t.date}</td>
                  <td>{t.description}</td>
                  <td className={t.amount < 0 ? "sky-out" : "sky-in"}>{t.amount}</td>
                  <td>
                    <select
                      className="sky-select"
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
