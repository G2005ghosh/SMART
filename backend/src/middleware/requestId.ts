import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";

declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

/**
 * Middleware that generates a unique request ID for each incoming HTTP request.
 * The ID is added to the request object and the response headers for end-to-end
 * tracing across services (backend → ML service → external APIs).
 * Logs from Pino will automatically include this ID via the redact/configuration.
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = uuidv4();
  req.id = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}