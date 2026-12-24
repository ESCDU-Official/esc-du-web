"use client";

import { motion } from "motion/react";

/**
 * A small crimson droplet that sends out two rings the first time it scrolls
 * into view. Purely decorative; under reduced motion only the dot remains.
 */
export function RippleDot({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`relative inline-flex size-2 shrink-0 ${className}`}>
      {[0, 1].map((k) => (
        <motion.span
          key={k}
          className="absolute inset-0 rounded-full border border-crimson"
          initial={{ scale: 1, opacity: 0 }}
          whileInView={{ scale: [1, 5.5], opacity: [0.8, 0] }}
          viewport={{ once: true, margin: "0px 0px -15% 0px" }}
          transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1], delay: 0.25 + k * 0.35 }}
        />
      ))}
      <motion.span
        className="relative size-2 rounded-full bg-crimson"
        initial={{ scale: 0 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -15% 0px" }}
        transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.15 }}
      />
    </span>
  );
}
