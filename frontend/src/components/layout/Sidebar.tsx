import { motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  CandlestickChart,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GitCompare,
  LayoutDashboard,
  Newspaper,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect } from "react";
import { useAppStore } from "../../store/AppStore";
import { getModelColor } from "../../utils/modelColors";

const MotionSpan = motion.span;

export const SIDEBAR_GROUPS = [
  {
    title: "ANALYTICS",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "analysis", label: "Stock Analysis", icon: CandlestickChart },
      { id: "prediction", label: "Price Prediction", icon: TrendingUp },
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [
      { id: "sentiment", label: "News Sentiment", icon: Newspaper },
      { id: "comparison", label: "Model Comparison", icon: BarChart3 },
      { id: "visualization", label: "Prediction Visualization", icon: GitCompare },
    ],
  },
];

export const SECTIONS = SIDEBAR_GROUPS.flatMap((g) => g.items);

const MODEL_STACK = ["lstm", "gru", "arima", "arimax"];

/**
 * Collapsible desktop sidebar and accessible mobile slide-over drawer with grouped navigation and Model Stack card.
 */
export function Sidebar({ activeSection, onSelectSection, mobileOpen, onCloseMobile, running }) {
  const { sidebarCollapsed, setSidebarCollapsed, selectedModels, isDark } = useAppStore();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!mobileOpen || !onCloseMobile) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseMobile();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const handleNav = (id) => {
    onSelectSection(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (collapsed, isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* SMART Brand Identity (clickable -> Overview) */}
      <div className="flex h-16 items-center justify-between border-b border-smart-border-subtle px-4">
        <button
          type="button"
          onClick={() => handleNav("overview")}
          aria-label="SMART Dashboard Home"
          className="focus-ring-smart flex min-w-0 items-center gap-2.5 overflow-hidden rounded-lg text-left transition-opacity hover:opacity-90"
        >
          <div className="smart-cta-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white shadow-sm">
            S
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-bold tracking-tight text-smart-text-primary">
                  SMART
                </p>
                {running && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-smart-positive">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    LIVE
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] font-medium text-smart-text-muted">
                Quant Forecasting
              </p>
            </div>
          )}
        </button>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="focus-ring-smart rounded-lg p-1.5 text-smart-text-secondary hover:bg-smart-hover hover:text-smart-text-primary lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Dashboard sections" className="flex-1 space-y-5 overflow-y-auto p-3">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-smart-text-muted">
                {group.title}
              </p>
            )}
            {group.items.map((sec) => {
              const Icon = sec.icon;
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleNav(sec.id)}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? sec.label : undefined}
                  className={`focus-ring-smart group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-all ${
                    active
                      ? "border border-smart-border-luminous bg-smart-elevated text-smart-text-primary shadow-sm"
                      : "border border-transparent text-smart-text-secondary hover:bg-smart-hover hover:text-smart-text-primary"
                  } ${collapsed ? "justify-center px-2" : ""}`}
                >
                  {active &&
                    (prefersReducedMotion ? (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-smart-accent" />
                    ) : (
                      <MotionSpan
                        layoutId={isMobile ? "sidebar-active-pill-mobile" : "sidebar-active-pill"}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-smart-accent shadow-[0_0_10px_var(--smart-accent-primary)]"
                      />
                    ))}
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      active ? "text-smart-accent" : "text-smart-text-muted group-hover:text-smart-text-primary"
                    }`}
                  />
                  {!collapsed && (
                    <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                      <span className="truncate">{sec.label}</span>
                      {sec.id === "prediction" && running && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-smart-warning">
                          LIVE
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom MODEL STACK Status Card */}
      {!collapsed && (
        <div className="mx-3 mb-3 rounded-xl border border-smart-border-subtle bg-smart-elevated p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-smart-text-muted">
              <Cpu className="h-3.5 w-3.5 text-smart-accent" />
              Model Stack
            </span>
            {running && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-smart-warning">
                LIVE
              </span>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            {MODEL_STACK.map((m) => {
              const enabled = selectedModels.includes(m);
              const dotColor = getModelColor(m, isDark);
              return (
                <span
                  key={m}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-semibold uppercase transition-colors ${
                    enabled
                      ? "border-smart-border-luminous bg-smart-surface text-smart-text-primary"
                      : "border-transparent bg-smart-canvas/60 text-smart-text-muted opacity-65"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: enabled ? dotColor : "#64748b" }}
                  />
                  {m}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Desktop Collapse Toggle */}
      <div className="hidden border-t border-smart-border-subtle p-3 lg:block">
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="focus-ring-smart flex w-full items-center justify-center gap-2 rounded-lg border border-smart-border-subtle bg-smart-elevated px-2.5 py-2 text-xs font-medium text-smart-text-secondary transition-colors hover:bg-smart-hover hover:text-smart-text-primary"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-smart-border-subtle bg-smart-surface transition-all duration-200 lg:block ${
          sidebarCollapsed ? "w-16" : "w-64"
        }`}
      >
        {navContent(sidebarCollapsed)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-40 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 border-r border-smart-border-subtle bg-smart-surface shadow-2xl">
            {navContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
