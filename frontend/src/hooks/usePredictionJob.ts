import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPredictionJob, startPredictionJob } from "../api/predictions";
import { useOptionalAppStore } from "../store/AppStore";

function isValidJobDetail(detail) {
  return Boolean(
    detail &&
      typeof detail === "object" &&
      typeof detail.jobId === "string" &&
      typeof detail.status === "string"
  );
}

function isNotFoundOrInvalidError(err) {
  const status = err?.status;
  const msg = err?.message || "";
  return status === 404 || /\b404\b|not found/i.test(msg);
}

/**
 * Start a training/forecasting job and poll until it reaches completed or failed.
 * Automatically re-fetches persisted `jobId` on mount/reload, clears stale 404/invalid job IDs,
 * and keeps `marketDataStatus.activeJobStatus` updated when mounted inside `AppStoreProvider`.
 *
 * @param {string|null} jobId
 * @param {(id: string|null) => void} [onJobStarted]
 * @returns {{ job: object|null, loading: boolean, error: string|null, trigger: (payload: object) => Promise<void> }}
 */
export function usePredictionJob(jobId, onJobStarted) {
  const store = useOptionalAppStore();
  const setMarketDataStatus = store?.setMarketDataStatus;
  const setStoreActiveJobId = store?.setActiveJobId;

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const jobRef = useRef(job);
  jobRef.current = job;

  const tickerRef = useRef(store?.ticker);
  tickerRef.current = store?.ticker;

  const triggerSeqRef = useRef(0);

  const onJobStartedRef = useRef(onJobStarted);
  onJobStartedRef.current = onJobStarted;

  const clearInvalidOrStaleJob = useCallback(() => {
    setJob(null);
    if (onJobStartedRef.current) {
      onJobStartedRef.current(null);
    } else if (setStoreActiveJobId) {
      setStoreActiveJobId(null);
    }
    if (setMarketDataStatus) {
      setMarketDataStatus({ activeJobStatus: null });
    }
  }, [setMarketDataStatus, setStoreActiveJobId]);

  const trigger = useCallback(
    async (payload) => {
      const seq = ++triggerSeqRef.current;
      const requestTicker =
        typeof payload?.ticker === "string" ? payload.ticker.trim().toUpperCase() : null;

      const isStale = () =>
        seq !== triggerSeqRef.current ||
        Boolean(
          requestTicker &&
            tickerRef.current &&
            requestTicker !== String(tickerRef.current).trim().toUpperCase()
        );

      setLoading(true);
      setError(null);
      if (setMarketDataStatus) {
        setMarketDataStatus({ activeJobStatus: "queued" });
      }
      try {
        const res = await startPredictionJob(payload);
        if (isStale()) return;
        if (!res?.jobId) {
          throw new Error("Prediction service returned an invalid job response.");
        }
        if (onJobStartedRef.current) {
          onJobStartedRef.current(res.jobId);
        } else if (setStoreActiveJobId) {
          setStoreActiveJobId(res.jobId);
        }
        const detail = await fetchPredictionJob(res.jobId);
        if (isStale()) return;
        if (!isValidJobDetail(detail)) {
          clearInvalidOrStaleJob();
          setError("Prediction job payload was invalid.");
          return;
        }
        jobRef.current = detail;
        setJob(detail);
        if (setMarketDataStatus) {
          setMarketDataStatus({ activeJobStatus: detail.status });
        }
        if (detail.status === "failed") {
          setError(detail.error || "Prediction job failed.");
        }
      } catch (err) {
        if (isStale()) return;
        setError(err?.message || "Failed to start prediction job.");
        if (setMarketDataStatus) {
          setMarketDataStatus({ activeJobStatus: "failed" });
        }
      } finally {
        if (seq === triggerSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [clearInvalidOrStaleJob, setMarketDataStatus, setStoreActiveJobId]
  );

  useEffect(() => {
    if (!jobId) {
      setJob(null);
      setError(null);
      setLoading(false);
      if (setMarketDataStatus) {
        setMarketDataStatus({ activeJobStatus: null });
      }
      return undefined;
    }

    let cancelled = false;
    let timerId = null;

    const existing = jobRef.current;
    if (existing && existing.jobId === jobId) {
      if (existing.status !== "queued" && existing.status !== "running") {
        return undefined;
      }
    } else {
      setLoading(true);
      setError(null);
    }

    let firstFetch = true;

    const poll = async () => {
      try {
        const detail = await fetchPredictionJob(jobId);
        if (cancelled) return;

        if (!isValidJobDetail(detail)) {
          clearInvalidOrStaleJob();
          setLoading(false);
          return;
        }

        if (
          typeof detail.ticker === "string" &&
          tickerRef.current &&
          detail.ticker.trim().toUpperCase() !== String(tickerRef.current).trim().toUpperCase()
        ) {
          if (firstFetch) {
            firstFetch = false;
            setLoading(false);
          }
          return;
        }

        setJob(detail);
        if (setMarketDataStatus) {
          setMarketDataStatus({ activeJobStatus: detail.status });
        }

        if (firstFetch) {
          firstFetch = false;
          setLoading(false);
        }

        if (detail.status === "queued" || detail.status === "running") {
          timerId = setTimeout(poll, 2000);
        } else if (detail.status === "failed") {
          setError(detail.error || "Prediction job failed.");
        }
      } catch (err) {
        if (cancelled) return;
        if (isNotFoundOrInvalidError(err)) {
          clearInvalidOrStaleJob();
          setError(null);
        } else {
          setError(err?.message || "Failed to fetch prediction job.");
          if (setMarketDataStatus) {
            setMarketDataStatus({ activeJobStatus: "failed" });
          }
        }
        setLoading(false);
      }
    };

    if (existing && existing.jobId === jobId) {
      timerId = setTimeout(poll, 2000);
    } else {
      poll();
    }

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [jobId, clearInvalidOrStaleJob, setMarketDataStatus]);

  return { job, loading, error, trigger };
}
