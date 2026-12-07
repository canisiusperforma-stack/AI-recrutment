"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { isApiError } from "@/lib/api-error";
import { Button } from "./button";

interface ErrorStateProps {
  error?: unknown;
  title?: string;
  onRetry?: () => void;
}

export function ErrorState({ error, title, onRetry }: ErrorStateProps) {
  const message = isApiError(error)
    ? error.message
    : error instanceof Error
      ? error.message
      : "Une erreur inattendue s'est produite.";

  return (
    <div
      role="alert"
      className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/40"
    >
      <AlertTriangle className="h-6 w-6 text-red-600" />
      <p className="font-medium text-red-800 dark:text-red-200">{title ?? "Erreur"}</p>
      <p className="max-w-md text-sm text-red-700 dark:text-red-300">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" /> Réessayer
        </Button>
      )}
    </div>
  );
}
