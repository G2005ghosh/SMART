import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStockSearch } from "../../hooks/useStockSearch";
import { useAppStore } from "../../store/AppStore";

/**
 * Ticker / company name search control with debounced backend lookup,
 * configurable aria-label, compact mode, Escape handling, and theme tokens.
 */
export function StockSearch({
  ariaLabel = "Search stock ticker",
  compact = false,
  className = "",
}) {
  const { ticker, setTicker } = useAppStore();
  const [input, setInput] = useState(ticker);
  const [open, setOpen] = useState(false);
  const { results, loading, error } = useStockSearch(input);
  const containerRef = useRef(null);

  useEffect(() => {
    setInput(ticker);
  }, [ticker]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (symbol) => {
    const upper = symbol.toUpperCase();
    setTicker(upper);
    setInput(upper);
    setOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      handleSelect(input.trim());
    }
  };

  const widthClass = compact ? "w-full min-w-0 md:w-64" : "w-full min-w-0 md:w-80";

  return (
    <div ref={containerRef} className={`relative ${widthClass} ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-smart-text-muted" />
        <input
          type="text"
          aria-label={ariaLabel}
          aria-expanded={open && (loading || Boolean(error) || results.length > 0)}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Search ticker (AAPL, RELIANCE.NS)"
          className="focus-ring-smart h-9 w-full min-w-0 rounded-lg border border-smart-border-subtle bg-smart-elevated pl-9 pr-3 text-sm text-smart-text-primary placeholder:text-smart-text-muted transition-colors focus:border-smart-accent focus:bg-smart-surface focus:outline-none"
        />
      </form>
      {open && (loading || error || results.length > 0) && (
        <ul
          role="listbox"
          className="smart-card-surface absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-xl py-1.5 text-sm shadow-xl"
        >
          {loading && (
            <li className="px-3 py-2 text-xs text-smart-text-muted">
              Searching tickers...
            </li>
          )}
          {!loading && error && (
            <li role="alert" className="px-3 py-2 text-xs text-smart-negative">
              {error}
            </li>
          )}
          {!loading &&
            !error &&
            results.map((item) => (
              <li key={item.symbol}>
                <button
                  type="button"
                  onClick={() => handleSelect(item.symbol)}
                  className="focus-ring-smart flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-smart-hover"
                >
                  <span className="font-mono text-xs font-semibold text-smart-text-primary">
                    {item.symbol}
                  </span>
                  <span className="truncate text-xs text-smart-text-secondary">
                    {item.name}
                  </span>
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}