import { Router } from "express";
import { history, search, summary } from "../controllers/stocks.controller.ts";
import { externalApiRateLimiter } from "../middleware/rateLimiter.ts";
import { validate } from "../middleware/validate.ts";
import {
  historyQuerySchema,
  searchQuerySchema,
  tickerParamSchema,
} from "../validators/stock.schema.ts";
import { withCache } from "../middleware/redisCache.ts";

const router = Router();

router.get("/search", externalApiRateLimiter, validate(searchQuerySchema, "query"), withCache(600), search);
router.get(
  "/:ticker/history",
  externalApiRateLimiter,
  validate(tickerParamSchema, "params"),
  validate(historyQuerySchema, "query"),
  withCache(600), history
);
router.get("/:ticker/summary", validate(tickerParamSchema, "params"), withCache(600), summary);

export default router;