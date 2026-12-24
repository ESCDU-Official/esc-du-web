"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { brand } from "@/content/site";

// Module scope survives client-side navigations but not full reloads, so the
// curtain plays on in-app navigation only — never on the first page load.
let hasMounted = false;

const EASE = [0.83, 0, 0.17, 1] as const;

/**
 * Page transition: re-mounted by Next.js on every navigation. A forest
 * curtain bearing the ESCDU mark lifts away while the new page settles in.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  // Captured once per mount: true for every in-app navigation after the first.
  const [isNavigation] = useState(() => hasMounted);
  useEffect(() => {
    hasMounted = true;
  }, []);
  const play = isNavigation && !reduce;

  return (
    <>
      {play && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-atmosphere-dark"
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          animate={{ clipPath: "inset(0% 0% 100% 0%)" }}
          transition={{ duration: 0.85, ease: EASE, delay: 0.15 }}
        >
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.4, ease: EASE, delay: 0.1 }}
          >
            <Image src={brand.mark.src} alt="" width={64} height={71} className="h-16 w-auto" />
          </motion.div>
        </motion.div>
      )}
      {/* Opacity only: a transform here would break GSAP-pinned sections. */}
      <motion.div
        initial={play ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: play ? 0.45 : 0 }}
      >
        {children}
      </motion.div>
    </>
  );
}
