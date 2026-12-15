import { AlertTriangle, RefreshCw, ShieldAlert, WifiOff } from "lucide-react";
import { classifyApiError } from "../../api/client";

/**
 * Visible error banner for API, HTTP status, or network failures with optional retry action.
 */
interface ErrorBannerProps {
  error?: any;
  message?: string;
  title?: string;
  status?: number | null;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorBanner({ error, message, title, status, onRetry, retryLabel = "Retry" }: ErrorBannerProps) {
  const input = error ?? message;
  if (!input) return null;

  const classified = classifyApiError(input, status);
  const displayTitle = title || classified.title;
  const displayMessage = classified.message;

  const IconComponent =
    classified.code === "NETWORK_ERROR" || classified.code === "TIMEOUT"
      ? WifiOff
      : classified.status === 401 || classified.status === 403
        ? ShieldAlert
        : AlertTriangle;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-900 dark:border-rose-400/25 dark:bg-rose-500/10 dark:text-rose-200"
    >
      <div className="flex items-start gap-3">
        <IconComponent className="mt-0.5 h-4 w-4 shrink-0 text-smart-negative" aria-hidden="true" />
        <div>
          <p className="font-semibold">{displayTitle}</p>
          <p className="mt-0.5 text-rose-800 dark:text-rose-300">{displayMessage}</p>
        </div>
      </div>

      {typeof onRetry === "function" && (
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring-smart inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/30 bg-white/70 px-3 py-1.5 text-xs font-semibold text-rose-900 transition-colors hover:bg-white dark:border-rose-400/30 dark:bg-rose-950/50 dark:text-rose-100 dark:hover:bg-rose-900/60"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
