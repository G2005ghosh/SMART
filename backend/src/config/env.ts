import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// backend/.env wins when present; repo-root .env is the shared fallback so
// INTERNAL_API_TOKEN matches the ML service no matter which folder starts the server.
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const DEFAULT_INTERNAL_TOKEN = "change-me-to-a-random-local-secret";

const envSchema = z.object({
  APP_ENV: z.enum(["development", "production", "test"]).default("development"),
  BACKEND_PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default("mongodb://localhost:27017/smart"),
  ML_SERVICE_URL: z.string().url().default("http://localhost:8000"),
  INTERNAL_API_TOKEN: z.string().min(1),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  CACHE_TTL_HOURS: z.coerce.number().positive().default(24),
  FINNHUB_API_KEY: z.string().optional().default(""),
  NEWSAPI_KEY: z.string().optional().default(""),
  LOG_LEVEL: z.string().default("info"),
  // Redis / BullMQ
  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional().default(""),
});

/**
 * Validate and return backend environment configuration.
 * @returns {z.infer<typeof envSchema>}
 */
export function loadEnv() {
  const parsed = envSchema.safeParse(process.env);
  // #region agent log
  fetch('http://127.0.0.1:7771/ingest/ef6447cf-33b7-4bf5-84d8-0e246436a853',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'92ea82'},body:JSON.stringify({sessionId:'92ea82',runId:'pre-fix',hypothesisId:'E',location:'env.ts:loadEnv',message:'loadEnv parsed env',data:{appEnv:process.env.APP_ENV,tokenMissing:!process.env.INTERNAL_API_TOKEN,tokenIsDefault:process.env.INTERNAL_API_TOKEN===DEFAULT_INTERNAL_TOKEN,parseSuccess:parsed.success,rejectsDefault:false},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  if (parsed.data.APP_ENV === "production" && parsed.data.INTERNAL_API_TOKEN === DEFAULT_INTERNAL_TOKEN) {
    throw new Error(
      "Invalid environment configuration: INTERNAL_API_TOKEN must not use the default placeholder when APP_ENV is production"
    );
  }
  return parsed.data;
}

export const env = loadEnv();