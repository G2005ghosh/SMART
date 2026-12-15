import { useEffect, useState } from "react";
import { searchStocks } from "../api/stocks";

/**
 * Debounced stock ticker search hook.
 * @param {string} query
 * @param {number} [delayMs=300]
 */
export function useStockSearch(query, delayMs = 300) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      setResults([]);
      setError(null);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await searchStocks(trimmed);
        if (!cancelled) {
          setResults(res.results || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setResults([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, delayMs]);

  return { results, loading, error };
}
