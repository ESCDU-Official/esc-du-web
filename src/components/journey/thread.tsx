"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

const NS = "http://www.w3.org/2000/svg";
const MINT = "#a9dbbb";
const FOREST = "#238a4c";
const CRIMSON = "#d94b50";

/** [x0, y0, x1, y1, x2, y2, x3, y3] — one cubic Bézier. */
type Seg = [number, number, number, number, number, number, number, number];

/**
 * The Thread — the crimson curve of the ESCDU logo, continued through the
 * page. A luminous head travels with the visitor (it sits a little below the
 * middle of the screen), drawing the thread behind it: down a margin, across
 * each section boundary through a node that ripples as it is crossed, and down
 * the opposite margin. It dives into the pinned Activities section and
 * re-emerges below it. Colour follows the section (mint on dark, forest on
 * light).
 *
 * Mapping is scroll position → document y → path length, so everything is
 * genuinely scroll-linked and reverses exactly on the way up. Geometry is
 * built and sampled once per ScrollTrigger refresh; scrolling only writes a
 * dash offset and a few transforms (no layout reads, no React state).
 *
 * Render inside a `relative` wrapper that contains sections marked with
 * data-thread="dark" | "light" | "pin".
 */
export function Thread() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const wrap = el.parentElement!;
      const svg = el.querySelector("svg")!;
      const paths = Array.from(svg.querySelectorAll<SVGPathElement>("[data-draw]"));
      const track = svg.querySelector<SVGPathElement>("[data-track]")!;
      const grad = svg.querySelector("linearGradient")!;
      const nodeLayer = svg.querySelector<SVGGElement>("[data-nodes]")!;
      const head = el.querySelector<HTMLDivElement>("[data-head]")!;
      const core = el.querySelector<HTMLDivElement>("[data-core]")!;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      let xs = new Float32Array(0);
      let ys = new Float32Array(0);
      let ls = new Float32Array(0);
      let total = 0;
      let wrapTop = 0;
      let vh = 0;
      let nodes: { y: number; ring: SVGCircleElement; dot: SVGCircleElement }[] = [];
      const proxy = { y: 0 };

      const headLine = () => window.scrollY + vh * 0.6 - wrapTop;

      const render = (y: number) => {
        const n = ys.length;
        if (!n) return;
        let len: number;
        let hx: number;
        let visible = true;
        if (y <= ys[0]) {
          len = 0;
          hx = xs[0];
          visible = false;
        } else if (y >= ys[n - 1]) {
          len = total;
          hx = xs[n - 1];
          y = ys[n - 1];
        } else {
          let lo = 0;
          let hi = n - 1;
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (ys[mid] <= y) lo = mid;
            else hi = mid;
          }
          const gap = ls[hi] === ls[lo]; // a pinned section: the thread is inside it
          const t = (y - ys[lo]) / (ys[hi] - ys[lo] || 1);
          len = ls[lo] + t * (ls[hi] - ls[lo]);
          hx = xs[lo] + t * (xs[hi] - xs[lo]);
          if (gap) visible = false;
        }
        const off = String(total - len);
        for (const p of paths) p.style.strokeDashoffset = off;

        let swell = 0;
        for (const nd of nodes) {
          const d = y - nd.y;
          swell = Math.max(swell, Math.exp(-((d / 110) ** 2)));
          const passed = d >= 0;
          const t = Math.min(1, Math.max(0, d / 340));
          nd.ring.style.transform = `scale(${0.12 + t * 0.88})`;
          nd.ring.style.opacity = passed ? String((1 - t) * 0.85) : "0";
          nd.dot.style.transform = `scale(${passed ? 1 : 0.45})`;
          nd.dot.style.fill = passed ? CRIMSON : "currentColor";
        }
        head.style.transform = `translate3d(${hx}px, ${y}px, 0)`;
        head.style.opacity = visible ? "1" : "0";
        core.style.transform = `scale(${1 + swell * 0.9})`;
      };

      const measure = () => {
        const r = wrap.getBoundingClientRect();
        wrapTop = r.top + window.scrollY;
        vh = window.innerHeight;
        const W = r.width;
        const H = r.height;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

        const secs = Array.from(wrap.querySelectorAll<HTMLElement>("[data-thread]")).map((s) => {
          const b = s.getBoundingClientRect();
          return { top: b.top - r.top, bottom: b.bottom - r.top, tone: s.dataset.thread };
        });
        if (!secs.length) return;

        const mobile = W < 768;
        const pad = Math.min(56, Math.max(20, W * 0.04)); // matches .container-x
        const L = pad * 0.5;
        const R = W - pad * 0.5;
        const cx = W / 2;
        const amp = Math.min(mobile ? 4 : 14, L * 0.7);

        // ——— Geometry ———
        const segs: Seg[] = [];
        const bounds = new Set<number>();
        let side = 1;
        for (const s of secs) {
          if (s.tone === "pin") continue;
          bounds.add(Math.round(s.top));
          bounds.add(Math.round(s.bottom));
          const sx = side > 0 ? R : L;
          side = -side;
          const yA = s.top;
          const yB = s.bottom;
          const d = Math.min(mobile ? 120 : 180, (yB - yA) * 0.3);
          const k = d * 0.55;
          segs.push([cx, yA, cx, yA + k, sx, yA + d - k, sx, yA + d]);
          const span = yB - yA - 2 * d;
          const count = Math.max(1, Math.round(span / (mobile ? 420 : 560)));
          const step = span / count;
          for (let j = 0; j < count; j++) {
            const y0 = yA + d + j * step;
            const a = (j % 2 ? -1 : 1) * amp;
            segs.push([sx, y0, sx + a, y0 + step * 0.33, sx - a, y0 + step * 0.66, sx, y0 + step]);
          }
          segs.push([sx, yB - d, sx, yB - d + k, cx, yB - k, cx, yB]);
        }

        // ——— Path string + samples (a jump between segments = a pinned gap) ———
        let dStr = "";
        const SX: number[] = [];
        const SY: number[] = [];
        const SL: number[] = [];
        let acc = 0;
        let px = NaN;
        let py = NaN;
        for (const [x0, y0, x1, y1, x2, y2, x3, y3] of segs) {
          const jump = !(Math.abs(x0 - px) < 0.5 && Math.abs(y0 - py) < 0.5);
          if (jump) {
            dStr += `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
            SX.push(x0);
            SY.push(y0);
            SL.push(acc);
          }
          dStr += `C${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} ${x3.toFixed(1)} ${y3.toFixed(1)}`;
          let lx = x0;
          let ly = y0;
          const steps = 24;
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const u = 1 - t;
            const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
            const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
            acc += Math.hypot(x - lx, y - ly);
            SX.push(x);
            SY.push(y);
            SL.push(acc);
            lx = x;
            ly = y;
          }
          px = x3;
          py = y3;
        }
        xs = Float32Array.from(SX);
        ys = Float32Array.from(SY);
        ls = Float32Array.from(SL);
        total = acc;

        for (const p of [...paths, track]) {
          p.setAttribute("d", dStr);
          p.setAttribute("pathLength", String(total));
        }
        for (const p of paths) p.style.strokeDasharray = `${total} ${total}`;

        // ——— Colour by section: mint over dark, forest over light ———
        grad.setAttribute("y2", String(H));
        grad.innerHTML = secs
          .filter((s) => s.tone !== "pin")
          .map((s) => {
            const c = s.tone === "dark" ? MINT : FOREST;
            const a = Math.max(0, (s.top + 60) / H);
            const b = Math.min(1, (s.bottom - 60) / H);
            return `<stop offset="${a}" stop-color="${c}"/><stop offset="${b}" stop-color="${c}"/>`;
          })
          .join("");

        // ——— Boundary nodes ———
        nodeLayer.replaceChildren();
        nodes = [...bounds]
          .sort((a, b) => a - b)
          .map((y) => {
            const g = document.createElementNS(NS, "g");
            const ring = document.createElementNS(NS, "circle");
            const dot = document.createElementNS(NS, "circle");
            for (const c of [ring, dot]) {
              c.setAttribute("cx", String(cx));
              c.setAttribute("cy", String(y));
              c.style.transformBox = "fill-box";
              c.style.transformOrigin = "center";
            }
            ring.setAttribute("r", mobile ? "34" : "56");
            ring.setAttribute("fill", "none");
            ring.setAttribute("stroke", CRIMSON);
            ring.setAttribute("stroke-width", "1");
            ring.style.opacity = "0";
            dot.setAttribute("r", "4");
            g.append(ring, dot);
            nodeLayer.append(g);
            return { y, ring, dot };
          });

        if (reduce) {
          for (const p of paths) p.style.strokeDashoffset = "0";
          for (const nd of nodes) nd.dot.style.fill = CRIMSON;
          head.style.opacity = "0";
          return;
        }
        proxy.y = headLine();
        render(proxy.y);
      };

      // Very light smoothing: wheel input is already eased by Lenis, so more
      // here would make the head trail the page.
      const follow = gsap.quickTo(proxy, "y", {
        duration: 0.15,
        ease: "power3.out",
        onUpdate: () => render(proxy.y),
      });
      if (!reduce) {
        ScrollTrigger.create({ start: 0, end: "max", onUpdate: () => follow(headLine()) });
      }

      // Rebuild after every ScrollTrigger refresh (pins settled) and whenever
      // the page's height changes (images, fonts).
      ScrollTrigger.addEventListener("refresh", measure);
      const raf = requestAnimationFrame(measure);
      let timer = 0;
      let lastH = 0;
      const ro = new ResizeObserver(([entry]) => {
        const h = Math.round(entry.contentRect.height);
        if (h === lastH) return;
        lastH = h;
        clearTimeout(timer);
        timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
      });
      ro.observe(wrap);

      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        ro.disconnect();
        ScrollTrigger.removeEventListener("refresh", measure);
      };
    },
    { scope: root },
  );

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full overflow-visible text-forest/40" preserveAspectRatio="none">
        <defs>
          <linearGradient id="thread-tone" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1" />
        </defs>
        {/* the route ahead, barely there */}
        <path data-track fill="none" stroke="url(#thread-tone)" strokeOpacity="0.14" strokeWidth="1" />
        {/* the drawn thread: a soft halo stroke under a fine bright line */}
        <path data-draw fill="none" stroke="url(#thread-tone)" strokeOpacity="0.16" strokeWidth="7" strokeLinecap="round" />
        <path data-draw fill="none" stroke="url(#thread-tone)" strokeWidth="1.6" strokeLinecap="round" />
        <g data-nodes />
      </svg>
      <div data-head className="absolute top-0 left-0 opacity-0 transition-opacity duration-300 will-change-transform">
        <div data-core className="relative -translate-x-1/2 -translate-y-1/2">
          <span className="absolute top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(217_75_80/0.45),rgb(217_75_80/0.12)_55%,transparent)]" />
          <span className="relative block size-2.5 rounded-full bg-crimson shadow-[0_0_0_3px_rgb(247_245_239/0.35)]" />
        </div>
      </div>
    </div>
  );
}
