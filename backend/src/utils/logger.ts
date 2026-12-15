import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import type { Request as ExpressRequest } from "express";

// Request ID for correlation across services (Loki/Tempo)
let requestId: string | undefined;

export function generateRequestId(): string {
  return uuidv4();
}

export function setRequestId(id: string) {
  requestId = id;
}

export function getRequestId(): string | undefined {
  return requestId;
}

/** Pino logger with request ID correlation and redaction */
export const logger = pino(
  {
    level: (process.env.LOG_LEVEL || "info").toLowerCase(),
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers['x-internal-token']",
        "FINNHUB_API_KEY",
        "NEWSAPI_KEY",
        "INTERNAL_API_TOKEN",
      ],
      censor: "[REDACTED]",
    },
    serializers: {
      req: pino.stdSerializers.req,
      res: pino.stdSerializers.res,
    },
  },
  pino.destination(1)
);

/** Attach request ID to logger context */
export function withRequestId(
  req: ExpressRequest,
  _res: any,
  next: any
) {
  const id = generateRequestId();
  setRequestId(id);
  req.id = id;
  logger.info({ requestId: id }, "Request started");
  next();
}

/** Request ID middleware for Loki/Tempo correlation */
export function requestIdMiddleware(req: ExpressRequest, _res: any, next: any) {
  const id = generateRequestId();
  setRequestId(id);
  req.id = id;
  next();
}