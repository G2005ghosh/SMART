import { AnimatePresence } from "framer-motion";
import {
  BarChart3,
  CandlestickChart,
  LayoutDashboard,
  MoreHorizontal,
  Newspaper,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { Disclaimer } from "../common/Disclaimer";
import { PageTransition } from "../common/MotionPrimitives";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

/**
 * Main responsive SaaS shell with collapsible sidebar, sticky header,
 * animated page transitions, disclaimer, and footer using SMART design tokens.
 */
export function DashboardLayout({
  activeSection,
  onSelectSection,
  onRunForecast,
  running,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-smart-canvas text-smart-text-primary">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        running={running}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeSection={activeSection}
          onRunForecast={onRunForecast}
          running={running}
          onOpenMobileNav={() => setMobileOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 p-4 pb-20 sm:p-6 lg:pb-6">
          <Disclaimer />
          <AnimatePresence mode="wait">
            <PageTransition key={activeSection}>{children}</PageTransition>
          </AnimatePresence>
        </main>
        <footer className="border-t border-smart-border-subtle bg-smart-surface px-4 py-3 pb-20 text-xs text-smart-text-muted sm:px-6 lg:pb-3">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-smart-text-secondary">
              SMART v0.1.0 · Stock Market Analysis &amp; Time-Series Forecasting
            </span>
            <span>Statistical estimates only, not investment advice</span>
          </div>
        </footer>
      </div>

      {/* Compact Mobile Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-smart-border-subtle bg-smart-surface/95 px-1 py-1.5 backdrop-blur-md lg:hidden"
      >
        {[
          { id: "overview", label: "Overview", icon: LayoutDashboard },
          { id: "analysis", label: "Analysis", icon: CandlestickChart },
          { id: "prediction", label: "Predict", icon: TrendingUp },
          { id: "sentiment", label: "News", icon: Newspaper },
          { id: "comparison", label: "Compare", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={active ? "page" : undefined}
              className={`focus-ring-smart flex min-w-[52px] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                active ? "text-smart-accent" : "text-smart-text-muted hover:text-smart-text-primary"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="More sections"
          className="focus-ring-smart flex min-w-[52px] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-semibold text-smart-text-muted hover:text-smart-text-primary"
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
