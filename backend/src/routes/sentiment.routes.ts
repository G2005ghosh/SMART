import { Router } from "express";
import { getSentiment } from "../controllers/sentiment.controller.ts";
import { externalApiRateLimiter } from "../middleware/rateLimiter.ts";
import { validate } from "../middleware/validate.ts";
import { tickerParamSchema } from "../validators/stock.schema.ts";

const router = Router();

router.get("/:ticker", externalApiRateLimiter, validate(tickerParamSchema, "params"), getSentiment);

export default router;