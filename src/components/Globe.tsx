"use client";

import createGlobe from "cobe";
import { useEffect, useRef } from "react";

/** Cities where the team works. Lat/long pairs. */
export const OFFICES: { name: string; loc: [number, number]; size: number }[] = [
  { name: "Bhopal (HQ)", loc: [23.2599, 77.4126], size: 0.1 },
  { name: "Delhi", loc: [28.6139, 77.209], size: 0.06 },
  { name: "Mumbai", loc: [19.076, 72.8777], size: 0.06 },
  { name: "Bengaluru", loc: [12.9716, 77.5946], size: 0.05 },
  { name: "Kolkata", loc: [22.5726, 88.3639], size: 0.04 },
  { name: "Pune", loc: [18.5204, 73.8567], size: 0.04 },
  { name: "Dubai", loc: [25.2048, 55.2708], size: 0.05 },
  { name: "London", loc: [51.5072, -0.1276], size: 0.05 },
  { name: "Singapore", loc: [1.3521, 103.8198], size: 0.05 },
  { name: "New York", loc: [40.7128, -74.006], size: 0.05 },
  { name: "Toronto", loc: [43.6532, -79.3832], size: 0.04 },
  { name: "Sydney", loc: [-33.8688, 151.2093], size: 0.04 },
];

export default function Globe({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<number | null>(null);
  const drag = useRef(0);

  useEffect(() => {
    if (!canvas.current) return;
    let phi = 4.6; // start facing India
    let width = canvas.current.offsetWidth;
    const onResize = () => canvas.current && (width = canvas.current.offsetWidth);
    window.addEventListener("resize", onResize);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const hq = OFFICES[0].loc;
    const globe = createGlobe(canvas.current, {
      devicePixelRatio: 2,
      width: width * 2,
      height: width * 2,
      phi,
      theta: 0.28,
      dark: 1,
      diffuse: 1.4,
      mapSamples: 20000,
      mapBrightness: 5,
      baseColor: [0.22, 0.24, 0.45],
      markerColor: [0.25, 0.85, 0.95],
      glowColor: [0.35, 0.35, 0.95],
      markers: OFFICES.map((o) => ({ location: o.loc, size: o.size })),
      // arcs from HQ to every city = work flowing across the team
      arcs: OFFICES.slice(1).map((o) => ({ from: hq, to: o.loc })),
      arcColor: [0.45, 0.55, 1],
      arcWidth: 0.6,
      arcHeight: 0.3,
    });
    let raf = 0;
    let t = 0;
    const loop = () => {
      if (pointer.current === null && !reduce) phi += 0.0035;
      t = (t + 0.006) % 1.6;
      globe.update({
        phi: phi + drag.current,
        width: width * 2,
        height: width * 2,
        arcs: OFFICES.slice(1).map((o, i) => {
          const p = Math.min(1, Math.max(0, (t - i * 0.03) * 1.6));
          return { from: hq, to: o.loc, progress: reduce ? 1 : p };
        }),
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    requestAnimationFrame(() => canvas.current && (canvas.current.style.opacity = "1"));
    return () => {
      cancelAnimationFrame(raf);
      globe.destroy();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className={`relative aspect-square w-full ${className}`}>
      <canvas
        ref={canvas}
        className="h-full w-full cursor-grab opacity-0 transition-opacity duration-1000 [contain:layout_paint_size]"
        onPointerDown={(e) => (pointer.current = e.clientX - drag.current * 200)}
        onPointerUp={() => (pointer.current = null)}
        onPointerOut={() => (pointer.current = null)}
        onPointerMove={(e) => {
          if (pointer.current !== null) drag.current = (e.clientX - pointer.current) / 200;
        }}
      />
    </div>
  );
}
