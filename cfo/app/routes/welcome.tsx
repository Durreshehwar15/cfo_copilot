import { useEffect } from "react";
import { Link } from "react-router";

import { ForestParallax } from "@/components/night/ForestParallax";

export function meta() {
  return [
    { title: "CFO Copilot - your cash flow, watched over" },
    { name: "description", content: "An AI agent that forecasts your cash, flags risks and proposes actions you approve." },
  ];
}

const FEATURES = [
  { ico: "✦", title: "Auto-categorize", text: "Drop in your transactions and the agent sorts every line into rent, tools, income and more. Fix any category and everything updates." },
  { ico: "☾", title: "90-day forecast", text: "See exactly when your cash runs out, or that you are safe, before it happens." },
  { ico: "⚑", title: "Risk radar", text: "Late invoices, overlapping subscriptions and strange spikes are spotted for you." },
  { ico: "★", title: "You stay in charge", text: "The agent proposes actions like a reminder email or a cancellation. You approve or reject each one." },
];

const STEPS = [
  { n: "01", title: "Load your money", text: "Transactions and invoices live in one database that both the dashboard and the agent read." },
  { n: "02", title: "Ask what if", text: "Lose a client? Hire someone at $4k a month? Slide a control or ask the agent and watch the forecast change." },
  { n: "03", title: "Approve the next step", text: "The action queue holds drafted reminders and savings ideas. One click approves or rejects." },
];

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".nt-reveal");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.15 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

export default function WelcomeRoute() {
  useReveal();

  return (
    <div className="nt-root nt-landing" style={{ minHeight: "100vh", background: "#040a1c" }}>
      <ForestParallax variant="scene" />

      <nav className="nt-nav">
        <a href="#top" className="nt-logo">
          <span className="nt-diamond"><span>★</span></span>CFO COPILOT
        </a>
        <div className="nt-nav-links">
          <a className="hide-sm" href="#features">Features</a>
          <a className="hide-sm" href="#how">How it works</a>
          <Link className="hide-sm" to="/chat">Agent</Link>
          <Link to="/dashboard" className="nt-btn">Open app</Link>
        </div>
      </nav>

      <section id="top" className="nt-section">
        <div className="nt-section-inner">
          <div className="nt-eyebrow nt-reveal">Powered by Agent-Native</div>
          <h1 className="nt-title nt-hero-title nt-reveal" data-d="1">
            CFO<br />Copilot
          </h1>
          <p className="nt-hero-sub nt-reveal" data-d="2">
            <span className="nt-script">a quiet watch over your cash flow</span>
            <br />
            An AI agent that forecasts your money, spots risks and proposes actions, while you stay in control.
          </p>
          <div className="nt-reveal" data-d="3" style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link to="/dashboard" className="nt-btn nt-btn-solid nt-btn-lg">Open the dashboard</Link>
            <Link to="/chat" className="nt-btn nt-btn-lg">Talk to the agent</Link>
          </div>
        </div>
      </section>

      <section id="features" className="nt-section">
        <div className="nt-section-inner">
          <div className="nt-eyebrow nt-reveal">What it does</div>
          <h2 className="nt-h2 nt-reveal" data-d="1">Four helpers, one calm view</h2>
          <div className="nt-grid">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="nt-feature nt-reveal" data-d={String(i % 4 === 0 ? 0 : Math.min(i, 3))}>
                <div className="ico">{f.ico}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="nt-section">
        <div className="nt-section-inner">
          <div className="nt-eyebrow nt-reveal">How it works</div>
          <h2 className="nt-h2 nt-reveal" data-d="1">From messy numbers to a plan</h2>
          <div className="nt-steps">
            {STEPS.map((s, i) => (
              <div key={s.n} className="nt-step nt-reveal" data-d={String(i)}>
                <div className="num">{s.n}</div>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="nt-section" style={{ minHeight: "70vh", textAlign: "center" }}>
        <div className="nt-section-inner">
          <h2 className="nt-h2 nt-reveal">See your next 90 days</h2>
          <p className="nt-reveal" data-d="1" style={{ color: "#b8d2f5", marginBottom: 26 }}>
            Open the dashboard, drag the what-if slider and watch the runway move.
          </p>
          <div className="nt-reveal" data-d="2">
            <Link to="/dashboard" className="nt-btn nt-btn-solid nt-btn-lg">Open the dashboard</Link>
          </div>
        </div>
      </section>

      <footer className="nt-footer">CFO Copilot · built for the hackathon</footer>
    </div>
  );
}
