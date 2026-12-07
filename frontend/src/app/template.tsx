"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/** Transition douce à chaque navigation (le template est remonté par l'App Router). */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
