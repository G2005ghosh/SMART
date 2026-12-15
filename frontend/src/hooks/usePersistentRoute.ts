import { useCallback, useEffect, useState } from "react";

export const SECTION_PATHS = {
  overview: "/overview",
  analysis: "/stock-analysis",
  prediction: "/price-prediction",
  sentiment: "/news-sentiment",
  comparison: "/model-comparison",
  visualization: "/prediction-visualization",
};

export const SECTION_LABELS = {
  overview: "Overview",
  analysis: "Stock Analysis",
  prediction: "Price Prediction",
  sentiment: "News Sentiment",
  comparison: "Model Comparison",
  visualization: "Prediction Visualization",
  "not-found": "Page Not Found",
};

/**
 * Resolve a dashboard section ID from a URL pathname.
 * "/" resolves to "overview"; unknown paths resolve to "not-found".
 * @param {string} pathname
 * @returns {string}
 */
export function resolveSectionFromPath(pathname) {
  const normalized = ((pathname || "/").replace(/\/+$/, "") || "/").toLowerCase();
  if (normalized === "/") return "overview";

  const entry = Object.entries(SECTION_PATHS).find(([, path]) => path === normalized);
  return entry ? entry[0] : "not-found";
}

/**
 * Persistent URL path routing synchronized with browser history (pushState / popstate).
 * Normalizes "/" to "/overview" while preserving unknown paths for 404 handling.
 * @returns {[string, (sectionId: string) => void]}
 */
export function usePersistentRoute() {
  const [activeSection, setActiveSection] = useState(() =>
    resolveSectionFromPath(typeof window !== "undefined" ? window.location.pathname : "/")
  );

  useEffect(() => {
    const resolved = resolveSectionFromPath(window.location.pathname);
    if (resolved !== "not-found") {
      const canonicalPath = SECTION_PATHS[resolved];
      const currentNormalized = (window.location.pathname || "/").replace(/\/+$/, "") || "/";

      if (currentNormalized !== canonicalPath) {
        try {
          window.history.replaceState(
            { section: resolved },
            "",
            `${canonicalPath}${window.location.search}`
          );
        } catch {
          // ignore history errors in restricted environments
        }
      }
    }

    const handlePopState = () => {
      setActiveSection(resolveSectionFromPath(window.location.pathname));
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((sectionId) => {
    const validId = SECTION_PATHS[sectionId] ? sectionId : "overview";
    const targetPath = SECTION_PATHS[validId];
    const currentNormalized = (window.location.pathname || "/").replace(/\/+$/, "") || "/";

    if (currentNormalized !== targetPath) {
      try {
        window.history.pushState(
          { section: validId },
          "",
          `${targetPath}${window.location.search}`
        );
      } catch {
        // ignore history errors
      }
    }
    setActiveSection(validId);
  }, []);

  return [activeSection, navigate];
}
