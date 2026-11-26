import { appPath } from "@agent-native/core/client/api-path";
import { useEffect, useRef } from "react";

import "./night.css";
import "./forest.css";

type Layer = { name: string; dx: number; dy: number; k: number };

// dx/dy: how far (px) the layer slides with the mouse. k: how fast it rises
// when you scroll. Bigger numbers = closer to the viewer.
const SCENE_LAYERS: Layer[] = [
  { name: "bg", dx: -6, dy: -4, k: 0.06 },
  { name: "rays", dx: -10, dy: -6, k: 0.1 },
  { name: "back", dx: -16, dy: -8, k: 0.18 },
  { name: "bushes", dx: -28, dy: -12, k: 0.3 },
  { name: "grass", dx: -36, dy: -14, k: 0.4 },
  { name: "front", dx: -52, dy: -20, k: 0.55 },
];

const SOFT_LAYERS: Layer[] = [
  { name: "bg", dx: -6, dy: -4, k: 0 },
  { name: "rays", dx: -10, dy: -6, k: 0 },
  { name: "front", dx: -30, dy: -12, k: 0 },
];

const FLIES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 61.3) % 100,
  top: 30 + ((i * 29.1) % 64),
  size: 3 + (i % 3),
  delay: (i * 0.7) % 6,
  dur: 6 + (i % 5) * 1.5,
}));

/**
 * Layered misty-forest scene.
 * - "scene": full parallax for the landing page (mouse + scroll), fixed to the screen.
 * - "home": the same scene inside the Get started page (mouse only).
 * - "soft": calm backdrop for app pages (mouse only), sits inside its parent.
 */
export function ForestParallax({ variant = "scene" }: { variant?: "scene" | "soft" | "home" }) {
  const ref = useRef<HTMLDivElement>(null);
  const layers = variant === "soft" ? SOFT_LAYERS : SCENE_LAYERS;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tx = 0, ty = 0, tsy = 0;
    let mx = 0, my = 0, sy = 0;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = (e: Event) => {
      if (variant !== "scene") return;
      const t = e.target as Document | HTMLElement;
      const y = t === document ? window.scrollY : (t as HTMLElement).scrollTop ?? 0;
      tsy = Math.min(y, window.innerHeight * 1.4);
    };
    const tick = () => {
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      sy += (tsy - sy) * 0.12;
      el.style.setProperty("--mx", mx.toFixed(4));
      el.style.setProperty("--my", my.toFixed(4));
      if (variant === "scene") {
        el.style.setProperty("--sy", sy.toFixed(1));
        const p = Math.min(1, sy / (window.innerHeight * 0.9)).toFixed(3);
        el.style.setProperty("--p", p);
        document.documentElement.style.setProperty("--landing-p", p);
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("scroll", onScroll, true);
      document.documentElement.style.removeProperty("--landing-p");
    };
  }, [variant]);

  const shadeVars =
    variant === "soft"
      ? ({ "--shade": 330 } as React.CSSProperties)
      : variant === "home"
        ? ({ "--shade": 90 } as React.CSSProperties)
        : undefined;

  return (
    <div ref={ref} className={`fp-root ${variant === "scene" ? "" : "fp-abs"}`} style={shadeVars} aria-hidden="true">
      {layers.map((l) => (
        <div
          key={l.name}
          className="fp-layer"
          style={{ "--dx": l.dx, "--dy": l.dy, "--k": l.k } as React.CSSProperties}
        >
          <div
            className={`fp-img fp-${l.name}`}
            style={{ backgroundImage: `url(${appPath(`/night/${l.name}.webp`)})` }}
          />
        </div>
      ))}
      <div className="fp-mist" />
      <div className="fp-mist two" />
      {FLIES.map((s, i) => (
        <span
          key={i}
          className="fp-fly"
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
      <div className="fp-shade" />
      {variant === "scene" && <div className="fp-night" />}
    </div>
  );
}
