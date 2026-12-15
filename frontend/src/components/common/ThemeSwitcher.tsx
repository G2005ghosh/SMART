import { Moon, Sun } from "lucide-react";
import { useAppStore } from "../../store/AppStore";

/**
 * Accessible Light / Dark theme toggle button.
 */
export function ThemeSwitcher() {
  const { isDark, toggleTheme } = useAppStore();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="focus-ring-smart inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-smart-border-subtle bg-smart-surface text-smart-text-secondary transition-colors hover:bg-smart-hover hover:text-smart-text-primary"
    >
      {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
