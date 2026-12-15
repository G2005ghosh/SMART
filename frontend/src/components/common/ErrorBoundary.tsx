import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import * as React from "react";

interface Props {
  children: React.ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  onReload?: () => void;
  onReturnToOverview?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * React ErrorBoundary wrapping the dashboard shell so unexpected render or lazy-import
 * errors present a friendly 500 recovery UI instead of a blank screen or raw stack trace.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    if (typeof this.props.onError === "function") {
      this.props.onError(error, errorInfo);
    } else if (typeof console !== "undefined" && typeof console.error === "function") {
      console.error("SMART Dashboard ErrorBoundary caught an error:", error, errorInfo);
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    if (typeof this.props.onReload === "function") {
      this.props.onReload();
      return;
    }
    try {
      if (typeof window !== "undefined" && typeof window.location?.reload === "function") {
        window.location.reload();
      }
    } catch {
      // ignore reload errors in restricted test environments
    }
  };

  handleReturnToOverview = () => {
    try {
      if (typeof window !== "undefined") {
        const search = window.location.search || "";
        if (window.location.pathname !== "/overview") {
          window.history.pushState({ section: "overview" }, "", `/overview${search}`);
          window.dispatchEvent(new window.PopStateEvent("popstate"));
        }
      }
    } catch {
      // ignore history errors in restricted environments
    }
    if (typeof this.props.onReturnToOverview === "function") {
      this.props.onReturnToOverview();
    }
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="flex min-h-screen items-center justify-center bg-smart-canvas px-4 py-12 text-smart-text-primary"
        >
          <div className="smart-card-surface w-full max-w-lg rounded-2xl border border-rose-500/30 bg-smart-surface p-6 text-center shadow-xl sm:p-8 dark:border-rose-400/25">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-smart-negative">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <span>500</span>
              <span aria-hidden="true">·</span>
              <span>Unexpected Application Error</span>
            </div>

            <h1 className="mt-4 text-xl font-bold tracking-tight text-smart-text-primary sm:text-2xl">
              Something went wrong
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-smart-text-secondary">
              The dashboard encountered an unexpected rendering error. Your saved preferences are
              safe—you can reload the dashboard or return to the Overview workspace.
            </p>

            {this.state.error && (
              <div className="mt-4 max-h-36 overflow-auto rounded-lg bg-rose-500/10 p-3 text-left font-mono text-xs text-rose-600 dark:text-rose-300">
                <p className="font-bold">{this.state.error.toString()}</p>
                {this.state.error.stack && (
                  <pre className="mt-1 whitespace-pre-wrap text-[10px] opacity-80">{this.state.error.stack}</pre>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="smart-cta-gradient focus-ring-smart inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reload Dashboard</span>
              </button>
              <button
                type="button"
                onClick={this.handleReturnToOverview}
                className="focus-ring-smart inline-flex items-center gap-2 rounded-xl border border-smart-border-subtle bg-smart-elevated px-4 py-2.5 text-sm font-semibold text-smart-text-primary transition-colors hover:bg-smart-hover"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Return to Overview</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
