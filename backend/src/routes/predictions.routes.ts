import { Router } from "express";
import { createPrediction, getPrediction } from "../controllers/predictions.controller.ts";
import { trainingRateLimiter } from "../middleware/rateLimiter.ts";
import { validate } from "../middleware/validate.ts";
import { createPredictionSchema, jobIdParamSchema } from "../validators/prediction.schema.ts";
import { withCache } from "../middleware/redisCache.ts";

const router = Router();

router.post(
  "/",
  trainingRateLimiter,
  validate(createPredictionSchema, "body"),
  withCache(60), createPrediction
);
router.get("/:jobId", withCache(30), getPrediction);

export default router;