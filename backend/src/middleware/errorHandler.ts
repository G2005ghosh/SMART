import { Request, Response, NextFunction } from "express";
import { env } from "../config/env.ts";
import { logger } from "../utils/logger.ts";

/**
 * Create an HTTP error with statusCode and code.
 */
export class ApiError extends Error {
  statusCode: number;
  code: string;
  status?: number;
  path?: string;

  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {string} [code]
   */
  constructor(statusCode: number, message: string, code = "API_ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

const UPSTREAM_5XX_MESSAGES: Record<number, string> = {
  502: "ML service returned an upstream error.",
  503: "ML service is unavailable.",
  504: "ML service request timed out.",
};

/**
 * Global Express error handler returning structured JSON without leaking internals.
 */
export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  const isCastError = err.name === "CastError";
  const statusCode = isCastError ? 400 : err.statusCode || err.status || 500;
  const code = isCastError
    ? "INVALID_ID"
    : err.code || (statusCode >= 500 ? "INTERNAL_ERROR" : "BAD_REQUEST");

  let message: string;
  if (isCastError) {
    message = `Invalid ${err.path || "identifier"} format.`;
  } else if (statusCode >= 500) {
    if (err instanceof ApiError && statusCode in UPSTREAM_5XX_MESSAGES) {
      message = err.message || UPSTREAM_5XX_MESSAGES[statusCode];
    } else {
      message = "An unexpected server error occurred.";
    }
  } else {
    message = err.message || "Request failed";
  }

  logger.error(
    {
      err: { message: err.message, code, statusCode },
      appEnv: env.APP_ENV,
      path: req.originalUrl,
      method: req.method,
    },
    "Request error"
  );

  res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}