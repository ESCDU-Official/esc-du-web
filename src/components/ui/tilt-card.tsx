"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

/**
 * Leans its content gently toward the pointer (a few degrees), lifts it, and
 * moves a soft sheen across it.
 * Mouse only; touch and reduced-motion users get a static card.
 */
export function TiltCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [4, -4]), { stiffness: 160, damping: 22 });
  const ry = useSpring(useTransform(mx, [0, 1], [-5, 5]), { stiffness: 160, damping: 22 });
  const sheenX = useTransform(mx, [0, 1], ["0%", "100%"]);
  const sheen = useTransform(
    sheenX,
    (x) => `radial-gradient(circle at ${x} 30%, rgb(255 255 255 / 0.12), transparent 55%)`,
  );

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <div className={`[perspective:1200px] ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div
        className="relative transition-[translate] duration-700 ease-editorial [transform-style:preserve-3d] group-hover:-translate-y-2"
        style={reduce ? undefined : { rotateX: rx, rotateY: ry }}
      >
        {children}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: sheen }}
        />
      </motion.div>
    </div>
  );
}
