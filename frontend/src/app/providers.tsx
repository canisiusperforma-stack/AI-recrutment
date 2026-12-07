"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { TooltipProvider } from "@/components/ui/controls";
import { ToastProvider } from "@/components/ui/toast";
import { ErrorBoundary } from "@/components/shared/error-boundary";
import { SessionBootstrap } from "@/components/shared/session-bootstrap";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={180}>
          <ToastProvider>
            <ErrorBoundary>
              <QueryClientProvider client={queryClient}>
                <SessionBootstrap>{children}</SessionBootstrap>
              </QueryClientProvider>
            </ErrorBoundary>
          </ToastProvider>
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
