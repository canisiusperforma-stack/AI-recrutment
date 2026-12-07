"use client";

import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { AnimatedCounter } from "@/components/motion/animated-counter";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  suffix,
  icon: Icon,
  trend,
  tone = "primary",
  index = 0,
}: {
  label: string;
  value: number;
  suffix?: string;
  icon: LucideIcon;
  trend?: number;
  tone?: "primary" | "accent" | "success" | "warning";
  index?: number;
}) {
  const tones = {
    primary: "from-primary/20 to-primary/5 text-primary",
    accent: "from-accent/20 to-accent/5 text-accent",
    success: "from-success/20 to-success/5 text-success",
    warning: "from-warning/20 to-warning/5 text-warning",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.07 }}
      whileHover={{ y: -4 }}
    >
      <Card className="group relative overflow-hidden p-5 hover:shadow-md">
        <div className={cn("absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl", tones[tone])} />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              <AnimatedCounter value={value} suffix={suffix} />
            </p>
          </div>
          <div className={cn("rounded-xl bg-gradient-to-br p-2.5", tones[tone])}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
        {trend !== undefined && (
          <div className="relative mt-4 flex items-center gap-1 text-xs">
            {trend >= 0 ? (
              <ArrowUpRight className="h-3.5 w-3.5 text-success" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5 text-danger" />
            )}
            <span className={trend >= 0 ? "font-medium text-success" : "font-medium text-danger"}>
              {trend > 0 ? "+" : ""}{trend}%
            </span>
            <span className="text-muted">vs. période précédente</span>
          </div>
        )}
      </Card>
    </motion.div>
  );
}
