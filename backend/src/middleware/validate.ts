import { Request, NextFunction } from "express";
import { z } from "zod";
import { ApiError } from "./errorHandler.ts";

/**
 * Validate req[source] against a zod schema and store parsed result back on req[source].
 */
export function validate(schema: z.ZodSchema, source: "body" | "query" | "params" = "body") {
  return function validateMiddleware(req: Request, _res: Express.Response, next: NextFunction) {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      const msg = parsed.error.issues
        .map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message))
        .join("; ");
      return next(new ApiError(400, msg, "VALIDATION_ERROR"));
    }
    req[source] = parsed.data as any;
    return next();
  };
}