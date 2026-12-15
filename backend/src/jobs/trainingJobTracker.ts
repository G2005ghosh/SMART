import { ForecastRun } from "../models/ForecastRun.ts";
import { ModelMetric } from "../models/ModelMetric.ts";
import { mlClient } from "../services/mlClient.service.ts";
import { logger } from "../utils/logger.ts";
import { Redis } from "ioredis";

const redis = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  // Stop retrying after a few tries so a missing Redis can't spam forever.
  retryStrategy: (times: number): number | null =>
    times > 3 ? null : Math.min(times * 500, 2000),
});

// Redis is best-effort progress tracking only. Without this listener ioredis
// throws "Unhandled error event" on every failed reconnect attempt.
let redisDownWarned = false;
redis.on("error", (err: Error) => {
  if (!redisDownWarned) {
    redisDownWarned = true;
    logger.warn({ err: err.message }, "Redis unavailable; job tracking continues without Redis");
  }
});

async function redisGet(key: string): Promise<string | null> {
  try {
    return await redis.get(key);
  } catch {
    return null;
  }
}

async function redisSet(key: string, value: string): Promise<void> {
  try {
    await redis.set(key, value, "EX", 86400);
  } catch {
    // best-effort only
  }
}

async function redisDel(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch {
    // best-effort only
  }
}

/**
 * Poll ML service for a training job until it completes or fails, then persist results.
 * Uses Redis to track polling state so a restarted process can resume where it left off.
 * @param {string} runId
 * @param {string} mlJobId
 */
export async function trackTrainingJob(runId: string, mlJobId: string) {
  const maxAttempts = 180;
  const maxConsecutiveErrors = 3;
  const redisKey = `training-job:${runId}`;

  // #region agent log
  fetch('http://127.0.0.1:7771/ingest/ef6447cf-33b7-4bf5-84d8-0e246436a853',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'92ea82'},body:JSON.stringify({sessionId:'92ea82',runId:'pre-fix',hypothesisId:'B',location:'trainingJobTracker.ts:trackTrainingJob',message:'trackTrainingJob entered',data:{runId,updateIsMock:typeof (ForecastRun.findByIdAndUpdate as {mock?: unknown}).mock==='object'},timestamp:Date.now()})}).catch(()=>{});
  // #endregion

  // Read last polling state from Redis without blocking the first poll.
  // A real Redis connect sits outside fake timers, so awaiting it here
  // registered the poll only after the caller had finished advancing time.
  let attempts = 0;
  const redisStarted = Date.now();
  const cachedPromise = redisGet(redisKey);
  void cachedPromise.then((value) => {
    if (attempts === 0 && value) {
      const parsedAttempts = Number.parseInt(value, 10);
      if (!Number.isNaN(parsedAttempts)) attempts = parsedAttempts;
    }
  });
  let consecutiveErrors = 0; // reset on each new session; Redis tracks persistent errors separately if needed

  const poll = async () => {
    attempts += 1;
    void redisSet(redisKey, attempts.toString()); // 24h TTL, best-effort

    try {
      const mlStatus = await mlClient.getTrainingStatus(mlJobId);
      // #region agent log
      fetch('http://127.0.0.1:7771/ingest/ef6447cf-33b7-4bf5-84d8-0e246436a853',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'92ea82'},body:JSON.stringify({sessionId:'92ea82',runId:'pre-fix',hypothesisId:'D',location:'trainingJobTracker.ts:poll',message:'poll received ml status',data:{runId,attempts,status:mlStatus?.status,hasError:Boolean(mlStatus?.error)},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      consecutiveErrors = 0;

      if (mlStatus.status === "running" || mlStatus.status === "queued") {
        await ForecastRun.findByIdAndUpdate(runId, { status: mlStatus.status });
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          await ForecastRun.findByIdAndUpdate(runId, {
            status: "failed",
            error: "Training job timed out while polling ML service.",
          });
        }
        return;
      }

      if (mlStatus.status === "failed") {
        await ForecastRun.findByIdAndUpdate(runId, {
          status: "failed",
          error: mlStatus.error || "ML training job failed.",
        });
        // clear Redis key on completion
        void redisDel(redisKey);
        return;
      }

      if (mlStatus.status === "completed" && mlStatus.result) {
        const res = mlStatus.result;
        const run = await ForecastRun.findByIdAndUpdate(
          runId,
          {
            status: "completed",
            modelVersion: res.model_version,
            testWindow: res.test_window,
            futureDates: res.future_dates,
            testPredictions: res.test_predictions,
            futureForecasts: res.future_forecasts,
            modelMetadata: res.model_metadata,
            sentimentCoverage: res.sentiment_coverage,
            selection: res.selection,
            warnings: res.warnings || [],
          },
          { new: true }
        );

        if (run && Array.isArray(res.metrics)) {
          for (const m of res.metrics) {
            await ModelMetric.updateOne(
              { runId: run._id, modelName: m.model },
              {
                $set: {
                  runId: run._id,
                  ticker: run.ticker,
                  modelName: m.model,
                  mae: m.mae,
                  rmse: m.rmse,
                  mape: m.mape,
                  excludedMapeRows: m.excluded_mape_rows ?? 0,
                  nSamples: m.n_samples ?? 0,
                  testStart: m.test_start,
                  testEnd: m.test_end,
                },
              },
              { upsert: true }
            );
          }
        }

        // clear Redis key on completion
        void redisDel(redisKey);
        return;
      }
    } catch (err) {
      consecutiveErrors += 1;
      // #region agent log
      fetch('http://127.0.0.1:7771/ingest/ef6447cf-33b7-4bf5-84d8-0e246436a853',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'92ea82'},body:JSON.stringify({sessionId:'92ea82',runId:'pre-fix',hypothesisId:'D',location:'trainingJobTracker.ts:pollCatch',message:'poll caught error',data:{runId,attempts,consecutiveErrors,willFail:!(consecutiveErrors<maxConsecutiveErrors&&attempts<maxAttempts),err:err instanceof Error?err.message:String(err)},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      logger.error(
        {
          runId,
          mlJobId,
          attempts,
          consecutiveErrors,
          err: err instanceof Error ? err.message : String(err),
        },
        "Error polling ML training job"
      );
      if (consecutiveErrors < maxConsecutiveErrors && attempts < maxAttempts) {
        setTimeout(poll, 2000);
      } else {
        try {
          await ForecastRun.findByIdAndUpdate(runId, {
            status: "failed",
            error: err instanceof Error ? err.message : String(err),
          });
          void redisDel(redisKey);
        } catch (dbErr) {
          logger.error(
            { runId, mlJobId, err: dbErr instanceof Error ? dbErr.message : String(dbErr) },
            "Failed to persist training job error state"
          );
        }
      }
    }
  };

  setTimeout(poll, 1000);

  const cached = await cachedPromise;
  // #region agent log
  fetch('http://127.0.0.1:7771/ingest/ef6447cf-33b7-4bf5-84d8-0e246436a853',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'92ea82'},body:JSON.stringify({sessionId:'92ea82',runId:'pre-fix',hypothesisId:'B',location:'trainingJobTracker.ts:afterRedisGet',message:'redisGet settled before poll schedule',data:{runId,cached,elapsedMs:Date.now()-redisStarted,attempts},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
}