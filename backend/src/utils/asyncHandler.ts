import { Request, Response, NextFunction } from "express";

type AsyncHandlerFn = (req: Request, res: Response, next: NextFunction) => Promise<any>;

/**
 * Wrap an async Express route handler and forward errors to next().
 */
export function asyncHandler(fn: AsyncHandlerFn) {
  return function wrappedHandler(req: Request, res: Response, next: NextFunction) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}