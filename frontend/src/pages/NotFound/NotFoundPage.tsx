import { ArrowLeft, Compass } from "lucide-react";
import { StaggerGroup, StaggerItem, TiltCard } from "../../components/common/MotionPrimitives";

/**
 * 404 Not Found page rendered for unknown dashboard routes without rewriting the URL.
 */
export function NotFoundPage({ onNavigate }) {
  const currentPath =
    typeof window !== "undefined" ? window.location.pathname : "/unknown";

  return (
    <section aria-labelledby="not-found-heading" className="py-6 sm:py-10">
      <StaggerGroup className="mx-auto max-w-xl">
        <StaggerItem>
          <TiltCard className="smart-card-surface relative overflow-hidden rounded-2xl border border-smart-border-luminous bg-gradient-to-br from-white via-slate-50 to-slate-100/70 p-6 text-center shadow-lg sm:p-10 dark:from-[#091122] dark:via-[#0c1528] dark:to-[#10203a]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-smart-border-luminous bg-smart-elevated text-smart-accent shadow-sm">
              <Compass className="h-7 w-7" aria-hidden="true" />
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-smart-border-subtle bg-smart-elevated/90 px-3 py-1 text-xs font-semibold tracking-wide text-smart-accent">
              <span>404</span>
              <span aria-hidden="true">·</span>
              <span>Route Not Found</span>
            </div>

            <h1
              id="not-found-heading"
              className="mt-4 text-2xl font-bold tracking-tight text-smart-text-primary sm:text-3xl"
            >
              Page Not Found
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-smart-text-secondary">
              The dashboard route{" "}
              <code className="rounded bg-smart-elevated px-1.5 py-0.5 font-mono text-xs text-smart-text-primary">
                {currentPath}
              </code>{" "}
              does not exist. Select a workspace from the navigation menu or return to the
              Overview dashboard.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate?.("overview")}
                className="smart-cta-gradient focus-ring-smart inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Return to Overview</span>
              </button>
            </div>
          </TiltCard>
        </StaggerItem>
      </StaggerGroup>
    </section>
  );
}
