import { useEffect, useRef } from "react";

import "./night.css";

const STARS = Array.from({ length: 90 }, (_, i) => ({
  left: (i * 37.7) % 100,
  top: (i * 53.3) % 78,
  size: 1 + (i % 3),
  delay: (i * 0.37) % 4,
  dur: 2 + (i % 5),
}));

const FLIES = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 61.3) % 100,
  top: 48 + ((i * 29.1) % 46),
  size: 3 + (i % 3),
  delay: (i * 0.7) % 6,
  dur: 6 + (i % 5) * 1.5,
}));

const SHOOTERS = [
  { top: "9%", left: "10%", delay: "0s" },
  { top: "24%", left: "52%", delay: "5s" },
  { top: "38%", left: "26%", delay: "9s" },
];

const WAVE_PATH =
  "M0,120 C150,60 300,180 450,120 C600,60 750,180 900,120 C1050,60 1200,180 1350,120 C1500,60 1650,180 1800,120 C1950,60 2100,180 2250,120 C2400,60 2550,180 2700,120 C2850,60 3000,180 3150,120 C3300,60 3450,180 3600,120 L3600,400 L0,400 Z";

/**
 * Animated blue night sky: stars, shooting stars, a glowing moon portal with
 * turning arc rings, drifting waves and fireflies. Layers move slightly with
 * the mouse. Set `fixed` to keep it behind a scrolling page.
 */
export function NightSky({ fixed = false, moon = true }: { fixed?: boolean; moon?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      el.style.setProperty("--mx", String((e.clientX / window.innerWidth - 0.5) * 2));
      el.style.setProperty("--my", String((e.clientY / window.innerHeight - 0.5) * 2));
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div ref={ref} className={`nt-layer ${fixed ? "nt-fixed" : ""}`} aria-hidden="true">
      <div className="nt-layer nt-par-1">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="nt-star"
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
          <span key={i} className="nt-shooter" style={{ top: s.top, left: s.left, animationDelay: s.delay }} />
        ))}
      </div>

      {moon && (
        <div className="nt-layer nt-par-2">
          <div className="nt-moon">
            <div className="nt-moon-glow" />
            <div className="nt-moon-core" />
            <div className="nt-moon-swirl" />
            <svg className="nt-ring nt-ring-a" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="104" strokeWidth="1.2" strokeDasharray="210 440" strokeOpacity=".8" />
              <circle cx="100" cy="100" r="112" strokeWidth=".8" strokeDasharray="120 580" strokeOpacity=".6" />
            </svg>
            <svg className="nt-ring nt-ring-b" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="120" strokeWidth="1" strokeDasharray="260 500" strokeOpacity=".55" />
              <circle cx="100" cy="100" r="128" strokeWidth=".7" strokeDasharray="70 700" strokeOpacity=".5" />
            </svg>
          </div>
        </div>
      )}

      <div className="nt-layer nt-par-3">
        <div className="nt-waves">
          <svg className="nt-wave" style={{ animationDuration: "70s" }} viewBox="0 0 3600 400" preserveAspectRatio="none">
            <path d={WAVE_PATH} fill="#0e2a66" fillOpacity=".55" />
          </svg>
          <svg className="nt-wave" style={{ animationDuration: "48s", bottom: "-6%" }} viewBox="0 0 3600 400" preserveAspectRatio="none">
            <path d={WAVE_PATH} fill="#0a1d4a" fillOpacity=".75" />
          </svg>
          <svg className="nt-wave" style={{ animationDuration: "32s", bottom: "-14%" }} viewBox="0 0 3600 400" preserveAspectRatio="none">
            <path d={WAVE_PATH} fill="#060f2b" fillOpacity=".95" />
          </svg>
        </div>
        {FLIES.map((s, i) => (
          <span
            key={i}
            className="nt-fly"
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
      </div>
    </div>
  );
}
