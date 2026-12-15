import rateLimit from "express-rate-limit";

/**
 * Rate limiter for heavy training endpoints.
 */
export const trainingRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many training requests. Please wait a minute before trying again.",
    },
  },
});

/**
 * Rate limiter for endpoints triggering upstream ML or external market/news APIs.
 */
export const externalApiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many requests. Please wait a minute before trying again.",
    },
  },
});