import { Router } from "express";
import { compareModels } from "../controllers/comparison.controller.ts";
import { validate } from "../middleware/validate.ts";
import { compareQuerySchema } from "../validators/prediction.schema.ts";
import { tickerParamSchema } from "../validators/stock.schema.ts";

const router = Router();

router.get(
  "/:ticker",
  validate(tickerParamSchema, "params"),
  validate(compareQuerySchema, "query"),
  compareModels
);

export default router;