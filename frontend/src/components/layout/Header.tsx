import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Download, Layers, Menu, Play, RefreshCw, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SECTION_LABELS } from "../../hooks/usePersistentRoute";
import { useAppStore } from "../../store/AppStore";
import { ThemeSwitcher } from "../common/ThemeSwitcher";
import { DateRangePicker } from "../controls/DateRangePicker";
import { HorizonSelector } from "../controls/HorizonSelector";
import { StockSearch } from "../controls/StockSearch";

const MotionButton = motion.button;

const iconButtonClass =
  "focus-ring-smart inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-smart-border-subtle bg-smart-surface text-smart-text-secondary transition-colors hover:bg-smart-hover hover:text-smart-text-primary disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Top toolbar header. One quiet sticky bar, grouped left-to-right:
 * search · ticker/source status · date range · horizon · workspace · theme · refresh · Run Forecast.
 * Refresh bumps the store refreshKey so the active sub-page refetches its data.
 */
export function Header(props: {
  activeSection?: string;
  onRunForecast?: () => void;
  running?: boolean;
  onOpenMobileNav?: () => void;
}) {
  const { activeSection = "overview", onRunForecast, running, onOpenMobileNav } = props;
  const {
    ticker,
    startDate,
    endDate,
    horizon,
    metric,
    selectedModels,
    chartPrefs,
    marketDataStatus,
    requestRefresh,
  } = useAppStore();
  const prefersReducedMotion = useReducedMotion();
  const [justRefreshed, setJustRefreshed] = useState(false);

  const sectionLabel = (SECTION_LABELS as Record<string, string>)[activeSection] || "Overview";
  const hasValidSource =
    typeof marketDataStatus?.source === "string" &&
    marketDataStatus.source.trim().length > 0 &&
    marketDataStatus.source.trim().toLowerCase() !== "null";

  useEffect(() => {
    if (!justRefreshed) return undefined;
    const t = setTimeout(() => setJustRefreshed(false), 700);
    return () => clearTimeout(t);
  }, [justRefreshed]);

  const handleRefresh = () => {
    requestRefresh();
    setJustRefreshed(true);
  };

  const statusPill = (
    <>
      <span className="inline-flex h-7 shrink-0 items-center gap-2 rounded-full border border-smart-border-luminous bg-smart-elevated px-2.5 font-mono text-xs font-semibold text-smart-accent">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-smart-accent" aria-hidden="true" />
        {ticker}
      </span>
      {running ? (
        <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 text-[11px] font-medium text-smart-warning">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
          Training job active
        </span>
      ) : hasValidSource ? (
        <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 text-[11px] font-semibold text-smart-positive">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
          <span className="capitalize">{marketDataStatus.source}</span>
        </span>
      ) : (
        <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-smart-border-subtle bg-smart-elevated px-2.5 text-[11px] font-medium text-smart-text-muted">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
          Standby
        </span>
      )}
    </>
  );

  const refreshButton = (
    <button
      type="button"
      onClick={handleRefresh}
      disabled={running}
      aria-label="Refresh data"
      title="Refresh data"
      className={iconButtonClass}
    >
      <RefreshCw
        className={`h-4 w-4 transition-transform duration-500 ${
          running || justRefreshed ? "rotate-180" : ""
        }`}
        aria-hidden="true"
      />
    </button>
  );

  const workspaceMenu = <WorkspaceMenu />;

  const runButton = (
    <MotionButton
      type="button"
      onClick={onRunForecast}
      disabled={running}
      aria-label={running ? "Training models" : `Run Forecast (${ticker})`}
      whileHover={running || prefersReducedMotion ? undefined : { scale: 1.02 }}
      whileTap={running || prefersReducedMotion ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      className="focus-ring-smart smart-cta-gradient inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 md:h-9 md:min-h-0"
    >
      <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">
        {running ? (
          "Training..."
        ) : (
          <>
            <span className="md:hidden">Run Forecast</span>
            <span className="hidden md:inline">Run Forecast ({ticker})</span>
          </>
        )}
      </span>
    </MotionButton>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-smart-border-subtle bg-smart-surface/90 px-3 py-2.5 backdrop-blur-md sm:px-4 lg:px-6">
      {/* Mobile: row 1 brand/actions, row 2 search, row 3 status + run */}
      <div className="flex flex-col gap-2 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenMobileNav}
              aria-label="Open navigation menu"
              className={`${iconButtonClass} lg:hidden`}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="truncate text-xs font-semibold text-smart-text-primary">
              SMART · {sectionLabel}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {workspaceMenu}
            <ThemeSwitcher />
            {refreshButton}
          </div>
        </div>
        <StockSearch compact className="w-full" />
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">{statusPill}</div>
          <div className="ml-auto flex-1 sm:flex-none">{runButton}</div>
        </div>
      </div>

      {/* Desktop toolbar: single row, wraps only on narrow widths */}
      <div className="hidden flex-wrap items-center gap-2 md:flex lg:gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className={`${iconButtonClass} lg:hidden`}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
        <StockSearch compact className="min-w-44 flex-1 sm:max-w-64" />
        <div className="flex shrink-0 items-center gap-2">{statusPill}</div>
        <span className="hidden h-6 w-px bg-smart-border-subtle xl:block" aria-hidden="true" />
        <div className="hidden items-center gap-2 xl:flex">
          <DateRangePicker />
          <HorizonSelector />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {workspaceMenu}
          <ThemeSwitcher />
          {refreshButton}
          {runButton}
        </div>
      </div>
    </header>
  );
}

/** Workspace popover: summary, horizon, export. Own ref/state so mobile + desktop instances stay independent. */
function WorkspaceMenu() {
  const { ticker, startDate, endDate, horizon, metric, selectedModels, chartPrefs, marketDataStatus } =
    useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const hasValidSource =
    typeof marketDataStatus?.source === "string" &&
    marketDataStatus.source.trim().length > 0 &&
    marketDataStatus.source.trim().toLowerCase() !== "null";

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleExportViewState = () => {
    const payload = {
      ticker,
      startDate,
      endDate,
      horizon,
      metric,
      selectedModels,
      chartPrefs,
      marketDataStatus: hasValidSource ? marketDataStatus : null,
      exportedAt: new Date().toISOString(),
    };
    try {
      const json = JSON.stringify(payload, null, 2);
      const BlobCtor = typeof window !== "undefined" ? window.Blob : null;
      const urlApi = typeof window !== "undefined" ? window.URL : null;
      if (BlobCtor && urlApi?.createObjectURL) {
        const blob = new BlobCtor([json], { type: "application/json" });
        const url = urlApi.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `smart-${ticker.toLowerCase()}-view-state.tson`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        urlApi.revokeObjectURL(url);
      }
    } catch {
      // ignore export errors in restricted environments
    }
    setMenuOpen(false);
  };

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((prev: boolean) => !prev)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label="Workspace menu"
        className="focus-ring-smart inline-flex h-9 items-center gap-1.5 rounded-lg border border-smart-border-subtle bg-smart-surface px-2.5 text-xs font-semibold text-smart-text-secondary transition-colors hover:bg-smart-hover hover:text-smart-text-primary"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-smart-accent" aria-hidden="true" />
        <span className="hidden sm:inline">Workspace</span>
        <ChevronDown
          className={`hidden h-3 w-3 shrink-0 transition-transform sm:inline ${
            menuOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Workspace configuration and export"
          className="smart-card-surface absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl p-3.5 shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-smart-border-subtle pb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-smart-text-primary">
              <Layers className="h-3.5 w-3.5 text-smart-accent" aria-hidden="true" />
              Workspace summary
            </span>
            <span className="rounded bg-smart-elevated px-1.5 py-0.5 font-mono text-[10px] font-semibold text-smart-accent">
              {ticker}
            </span>
          </div>

          <div className="mt-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-smart-text-muted">Window</span>
              <span className="tabular-nums font-mono font-medium text-smart-text-primary">
                {startDate} to {endDate}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-smart-text-muted">Rank metric</span>
              <span className="font-mono font-semibold uppercase text-smart-text-primary">
                {metric}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-smart-text-muted">Model stack</span>
              <span className="truncate font-mono text-[11px] font-semibold uppercase text-smart-text-secondary">
                {selectedModels.join(", ")}
              </span>
            </div>
          </div>

          <div className="mt-3 border-t border-smart-border-subtle pt-3">
            <HorizonSelector className="w-full justify-between" />
          </div>

          <div className="mt-3 border-t border-smart-border-subtle pt-2.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleExportViewState}
              className="focus-ring-smart flex w-full items-center justify-center gap-2 rounded-lg border border-smart-border-subtle bg-smart-elevated px-3 py-2 text-xs font-semibold text-smart-text-primary transition-colors hover:bg-smart-hover"
            >
              <Download className="h-3.5 w-3.5 text-smart-accent" aria-hidden="true" />
              <span>Export view state (JSON)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
