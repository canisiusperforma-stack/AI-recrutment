"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/controls";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { applicationsService } from "@/features/applications/services/applications-service";
import type { Notification } from "@/features/applications/types";
import { notifications as demoNotifications } from "@/lib/demo-data";

const fallback: Notification[] = demoNotifications.map((item) => ({
  id: item.id,
  type: "SYSTEM",
  title: item.title,
  body: item.body,
  data: {},
  read_at: item.unread ? null : "2026-01-01T00:00:00.000Z",
  created_at: "2026-01-01T00:00:00.000Z",
}));

export function NotificationBell() {
  const query = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      try { return await applicationsService.notifications(); } catch { return fallback; }
    },
  });
  const items = query.data ?? [];
  const unread = items.filter((item) => !item.read_at).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative rounded-full" aria-label={`${unread} notifications non lues`}>
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white"
            >
              {unread}
            </motion.span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0">
        <div className="flex items-center justify-between border-b border-border p-4">
          <p className="text-sm font-semibold">Notifications</p>
          <Badge tone="primary">{unread} nouvelles</Badge>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          <AnimatePresence initial={false}>
            {items.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04 }}
                className={`rounded-xl p-3 ${!item.read_at ? "bg-primary-soft/60" : ""}`}
              >
                <p className="text-xs font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-muted">{item.body}</p>
                <p className="mt-1.5 text-[10px] text-muted/70">
                  {new Date(item.created_at).toLocaleString("fr-FR")}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
          {!items.length && <p className="p-4 text-center text-xs text-muted">Aucune notification.</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}
