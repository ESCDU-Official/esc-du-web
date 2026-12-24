"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/**
 * The hero's plotted field, drawn on one <canvas> around the logo's lens:
 *  1. a fine coordinate grid that rings the lens and fades away from it;
 *  2. two faint curves crossing at the lens — the rising one continues the
 *     logo's own curve, a dashed counter-curve meets it there;
 *  3. desktop: a line series along the lower right whose observations appear
 *     as the line draws, ending in a crimson point and a faint projection fan.
 *
 * Abstract shapes only: no labels, numbers or real data.
 *
 * Motion: lines draw themselves in once, then breathe very slowly. Inside the
 * lens everything is cleared, so the mark always stands on clean glass.
 *
 * Performance: one canvas, the grid pre-rendered once per resize, frames on
 * GSAP's shared ticker (the same loop that drives Lenis and ScrollTrigger),
 * paused off-screen and in hidden tabs. Reduced motion: one finished frame.
 */
export function HeroCanvas({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const deskQuery = window.matchMedia("(min-width: 1024px)");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let desk = false;
    let running = false;
    let visible = true;
    let frameNo = 0;
    // Animation time (s). Reduced motion starts past every draw-in.
    let t = reduce ? 30 : 0;
    // Lens centre and radius, in canvas pixels (its start position, before scroll).
    let cx = 0;
    let cy = 0;
    let lensR = 0;
    let grid: HTMLCanvasElement | null = null;
    let pointer: { x: number; y: number } | null = null;

    const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
    /** 0→1 draw-in progress of an element that starts at `delay` and lasts `dur`. */
    const reveal = (delay: number, dur: number) => easeOut((t - delay) / dur);

    // An invented, smooth series — a shape, not data.
    const series = (x: number) =>
      0.5 +
      0.2 * Math.sin(x * 0.55 + 1.3) +
      0.09 * Math.sin(x * 1.37 + 4.1) +
      0.05 * Math.sin(x * 3.1 + 2.2) +
      0.022 * Math.sin(x * 7.3 + 5.0);

    /** Mirrors the mark's CSS layout (see hero.tsx): its start state, before any scroll. */
    const layout = () => {
      const vh = window.innerHeight;
      desk = deskQuery.matches;
      if (desk) {
        // h-[112vh] mark, translate(24vw, 2vh) scale(0.34); lens = 128% of its width.
        cx = w / 2 + window.innerWidth * 0.24;
        cy = h / 2 + vh * 0.02;
        lensR = (1.12 * vh * (862 / 951) * 1.28 * 0.34) / 2;
      } else {
        // pt-[10svh], h-[22svh] (sm: 30svh). The section is at least 640px tall.
        const svh = h > 640 ? h : Math.min(h, vh);
        const markH = (window.innerWidth >= 640 ? 0.3 : 0.22) * svh;
        cx = w / 2;
        cy = 0.1 * svh + markH / 2;
        lensR = (markH * (862 / 951) * 1.28) / 2;
      }
    };

    /** The grid, drawn once: a ring around the lens, cleared inside, fading outward. */
    const buildGrid = () => {
      const g = document.createElement("canvas");
      g.width = canvas.width;
      g.height = canvas.height;
      const c = g.getContext("2d");
      if (!c) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const step = desk ? 56 : 40;
      c.lineWidth = 1;
      c.strokeStyle = "rgba(169,219,187,0.065)";
      c.beginPath();
      for (let x = cx % step; x < w; x += step) {
        const px = Math.round(x) + 0.5;
        c.moveTo(px, 0);
        c.lineTo(px, h);
      }
      for (let y = cy % step; y < h; y += step) {
        const py = Math.round(y) + 0.5;
        c.moveTo(0, py);
        c.lineTo(w, py);
      }
      c.stroke();
      // Minor ticks where gridlines cross — a hint of graph paper, no labels.
      c.fillStyle = "rgba(169,219,187,0.13)";
      for (let x = cx % step; x < w; x += step)
        for (let y = cy % step; y < h; y += step) c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);

      const outer = lensR * (desk ? 3.4 : 3.2);
      const mask = c.createRadialGradient(cx, cy, 0, cx, cy, outer);
      mask.addColorStop(0, "rgba(0,0,0,0)");
      mask.addColorStop((lensR * 1.02) / outer, "rgba(0,0,0,0)");
      mask.addColorStop((lensR * 1.5) / outer, "rgba(0,0,0,1)");
      mask.addColorStop(0.62, "rgba(0,0,0,0.45)");
      mask.addColorStop(1, "rgba(0,0,0,0)");
      c.globalCompositeOperation = "destination-in";
      c.fillStyle = mask;
      c.fillRect(0, 0, w, h);
      grid = g;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // Hidden (Next.js keeps the page in the DOM when navigating away): keep
      // the last good size, as a 0×0 grid cannot be drawn. The observer fires
      // again when the canvas is back.
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout();
      buildGrid();
    };

    /** Strokes `pts` up to progress p (0..1) along their index. */
    const strokeTo = (pts: [number, number][], p: number) => {
      if (p <= 0) return;
      const end = p * (pts.length - 1);
      const n = Math.floor(end);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      if (n < pts.length - 1) {
        const f = end - n;
        const [ax, ay] = pts[n];
        const [bx, by] = pts[n + 1];
        ctx.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f);
      }
      ctx.stroke();
    };

    /** The two curves crossing at the lens. */
    const drawCurves = () => {
      const sx = desk ? w * 0.42 : w * 0.5;
      const sy = desk ? sx : w * 0.32;
      const x0 = desk ? w * 0.5 : 0;
      const x1 = w;
      const steps = desk ? 90 : 50;
      const a: [number, number][] = [];
      const b: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const x = x0 + (i / steps) * (x1 - x0);
        const u = (x - cx) / sx;
        // Rising, steepening — it carries the logo's curve out into the field.
        a.push([x, cy - sy * (0.9 * u + 0.25 * u * u * u) + sy * 0.014 * Math.sin(t * 0.22 + u * 2.4)]);
        // Falling, flattening — the counter-curve that meets it at the lens.
        b.push([x, cy + sy * 0.818 * (1 - Math.exp(-1.1 * u)) + sy * 0.014 * Math.sin(t * 0.19 + u * 2.1 + 1.7)]);
      }
      // Fade in from the copy side (desktop) and towards the edges.
      const fade = (alpha: number, rgb: string) => {
        const gr = ctx.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, `rgba(${rgb},0)`);
        gr.addColorStop(desk ? 0.22 : 0.18, `rgba(${rgb},${alpha})`);
        gr.addColorStop(desk ? 0.9 : 0.82, `rgba(${rgb},${alpha})`);
        gr.addColorStop(1, `rgba(${rgb},0)`);
        return gr;
      };
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.setLineDash([2, 7]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = fade(0.34, "169,219,187");
      strokeTo(b, reveal(0.9, 2.6));
      ctx.setLineDash([]);

      ctx.lineWidth = desk ? 1.25 : 1;
      ctx.strokeStyle = fade(0.5, "214,236,222");
      strokeTo(a, reveal(0.6, 2.6));

      // A few observations sit on the rising curve, appearing as it reaches them.
      const pa = reveal(0.6, 2.6);
      const marks = desk ? [0.3, 0.42, 0.78, 0.86] : [0.12, 0.24, 0.76, 0.88];
      for (const m of marks) {
        const i = Math.round(m * steps);
        const o = clamp01((pa * steps - i) / 6);
        if (o <= 0) continue;
        drawPoint(a[i][0], a[i][1], o * 0.85, 2.4);
      }
    };

    const drawPoint = (x: number, y: number, o: number, r: number) => {
      ctx.fillStyle = `rgba(8,26,17,${o})`;
      ctx.strokeStyle = `rgba(247,245,239,${o * 0.8})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    /** Desktop: the series below the lens, its observations and the projection beyond it. */
    const drawSeries = () => {
      const left = w * 0.4;
      const now = w * 0.885; // the last observation
      const right = w * 1.02;
      const top = h * 0.75;
      const bottom = h * 0.9;
      const span = bottom - top;
      const steps = 110;
      const units = 8;
      const offset = 2.4 + t * 0.03; // very slow morph of the whole series
      const yAt = (u: number) => bottom - series(offset + u * units) * span;
      const pts: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        pts.push([left + u * (now - left), yAt(u)]);
      }
      const p = reveal(1.2, 2.8);

      const stroke = ctx.createLinearGradient(left, 0, now, 0);
      stroke.addColorStop(0, "rgba(169,219,187,0)");
      stroke.addColorStop(0.3, "rgba(169,219,187,0.45)");
      stroke.addColorStop(1, "rgba(247,245,239,0.85)");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      strokeTo(pts, p);

      // Observations fade in as the line passes them; the pointer brightens nearby ones.
      for (let i = 10; i < steps; i += 10) {
        const o = clamp01((p * steps - i) / 8) * Math.min(1, i / 40);
        if (o <= 0) continue;
        const [x, y] = pts[i];
        let k = 0;
        if (pointer) k = Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 140);
        drawPoint(x, y, Math.min(1, o * (0.75 + k * 0.4)), 2.6 + k * 1.4);
      }

      // Beyond the last observation: a soft fan of possible paths, no figures.
      const f = reveal(3.6, 1.4);
      const [nx, ny] = pts[steps];
      if (f > 0) {
        const slope = (pts[steps][1] - pts[steps - 6][1]) / (pts[steps][0] - pts[steps - 6][0]);
        const reach = (right - nx) * f;
        const mid = (x: number) => ny + slope * 0.6 * (x - nx);
        const spread = (x: number) => (x - nx) * 0.2;
        const band = ctx.createLinearGradient(nx, 0, right, 0);
        band.addColorStop(0, `rgba(169,219,187,${0.09 * f})`);
        band.addColorStop(1, "rgba(169,219,187,0)");
        ctx.fillStyle = band;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        for (let x = nx; x <= nx + reach; x += 4) ctx.lineTo(x, mid(x) - spread(x));
        for (let x = nx + reach; x >= nx; x -= 4) ctx.lineTo(x, mid(x) + spread(x));
        ctx.closePath();
        ctx.fill();
        ctx.setLineDash([3, 6]);
        const dash = ctx.createLinearGradient(nx, 0, right, 0);
        dash.addColorStop(0, `rgba(247,245,239,${0.4 * f})`);
        dash.addColorStop(1, "rgba(247,245,239,0)");
        ctx.strokeStyle = dash;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + reach, mid(nx + reach));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // The latest observation, in crimson, softly pulsing.
      const c = clamp01((p - 0.97) / 0.03);
      if (c > 0) {
        const pulse = reduce ? 0.5 : (Math.sin(t * 1.8) + 1) / 2;
        ctx.fillStyle = `rgba(217,75,80,${(0.14 + pulse * 0.1) * c})`;
        ctx.beginPath();
        ctx.arc(nx, ny, 9 + pulse * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(217,75,80,${c})`;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      if (grid) {
        ctx.globalAlpha = reveal(0.2, 1.8);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(grid, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1;
      }
      drawCurves();
      // Clear the lens: the mark always sits on clean glass.
      const clear = ctx.createRadialGradient(cx, cy, lensR * 0.9, cx, cy, lensR * 1.12);
      clear.addColorStop(0, "rgba(0,0,0,0.92)");
      clear.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = clear;
      ctx.fillRect(cx - lensR * 1.2, cy - lensR * 1.2, lensR * 2.4, lensR * 2.4);
      ctx.globalCompositeOperation = "source-over";
      if (desk) drawSeries();
    };

    const tick = (_time: number, deltaMs: number) => {
      t += Math.min(deltaMs / 1000, 0.05);
      // Phones: once drawn in, the slow breathing needs only every other frame.
      if (!desk && t > 4 && frameNo++ % 2) return;
      draw();
    };

    const start = () => {
      if (running || reduce || !visible || document.hidden) return;
      running = true;
      gsap.ticker.add(tick);
    };
    const stop = () => {
      if (!running) return;
      running = false;
      gsap.ticker.remove(tick);
    };

    resize();
    draw(); // first frame now (the only one with reduced motion)

    const ro = new ResizeObserver(() => {
      resize();
      if (!running) draw();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);

    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !running) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      pointer = x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null;
    };
    const onLeave = () => (pointer = null);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
