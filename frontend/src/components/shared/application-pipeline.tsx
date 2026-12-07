"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import type { ApplicationStage } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const stages: ApplicationStage[] = ["NOUVEAU", "PRÉSÉLECTION", "ENTRETIEN", "ÉVALUATION", "OFFRE"];

export function ApplicationPipeline({ current }: { current: ApplicationStage }) {
  const activeIndex = stages.indexOf(current);

  return (
    <div className="flex w-full items-center gap-1.5">
      {stages.map((stage, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        return (
          <div key={stage} className="flex flex-1 items-center gap-1.5">
            <div className="relative flex flex-1 flex-col items-center gap-2">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.08, type: "spring", stiffness: 320, damping: 22 }}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-colors",
                  done && "border-primary bg-primary text-primary-foreground",
                  active && "border-primary bg-primary-soft text-primary shadow-[0_0_0_5px_var(--primary-soft)]",
                  !done && !active && "border-border bg-surface text-muted",
                )}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </motion.div>
              <span className={cn("hidden text-center text-[10px] font-medium sm:block", active ? "text-primary" : "text-muted")}>
                {stage}
              </span>
            </div>
            {index < stages.length - 1 && (
              <div className={cn("h-0.5 flex-1 rounded-full", done ? "bg-primary" : "bg-border")} />
            )}
          </div>
        );
      })}
    </div>
  );
}
