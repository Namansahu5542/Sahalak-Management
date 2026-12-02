"use client";

import { useEffect, useRef } from "react";

export default function OwnerDashboardBackground() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || reduced.matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const move = (event) => {
      x = (event.clientX / window.innerWidth - 0.5) * 12;
      y = (event.clientY / window.innerHeight - 0.5) * 10;
      if (!frame) frame = requestAnimationFrame(() => {
        root.style.setProperty("--px", `${x}px`);
        root.style.setProperty("--py", `${y}px`);
        root.style.setProperty("--glow-x", `${event.clientX}px`);
        root.style.setProperty("--glow-y", `${event.clientY}px`);
        frame = 0;
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); if (frame) cancelAnimationFrame(frame); };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="owner-dashboard-bg">
      <svg className="owner-ribbons owner-ribbons-one" viewBox="0 0 1440 700" preserveAspectRatio="none">
        <path d="M-30 410 C170 210 280 610 470 400 S760 180 940 400 1220 560 1480 230" />
        <path d="M-40 480 C170 300 300 650 500 460 S770 240 970 440 1260 600 1480 330" />
      </svg>
      <svg className="owner-ribbons owner-ribbons-two" viewBox="0 0 1440 700" preserveAspectRatio="none">
        <path d="M-20 90 C240 290 330 10 570 190 S860 500 1040 250 1280 130 1470 420" />
        <path d="M-40 160 C220 350 350 90 580 250 S880 550 1080 330 1270 210 1480 500" />
      </svg>
      <div className="owner-pointer-glow" />
      <style>{`
        .owner-dashboard-bg{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--g) 52%,var(--bg)) 0%,var(--bg) 72%);--px:0px;--py:0px;--glow-x:50vw;--glow-y:45vh}
        .owner-dashboard-bg:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 25%,color-mix(in srgb,var(--bg) 66%,transparent) 100%)}
        .owner-ribbons{position:absolute;inset:-4%;width:108%;height:108%;fill:none;stroke:color-mix(in srgb,var(--c) 30%,transparent);stroke-width:1.1;filter:drop-shadow(0 0 9px color-mix(in srgb,var(--c) 28%,transparent));transform:translate(var(--px),var(--py));animation:owner-drift 32s ease-in-out infinite alternate}
        .owner-ribbons path{vector-effect:non-scaling-stroke}.owner-ribbons-one{opacity:.45}.owner-ribbons-two{opacity:.3;animation-duration:39s;animation-direction:alternate-reverse}
        .owner-pointer-glow{position:absolute;inset:0;background:radial-gradient(360px circle at var(--glow-x) var(--glow-y),color-mix(in srgb,var(--c) 12%,transparent),transparent 75%)}
        @keyframes owner-drift{to{transform:translate(calc(var(--px) * -1),calc(var(--py) * -1)) scale(1.015)}}
        @media(prefers-reduced-motion:reduce){.owner-ribbons{animation:none;transform:none}.owner-pointer-glow{display:none}}
      `}</style>
    </div>
  );
}
