import { Router } from "express";
import comparisonRoutes from "./comparison.routes.ts";
import healthRoutes from "./health.routes.ts";
import predictionsRoutes from "./predictions.routes.ts";
import sentimentRoutes from "./sentiment.routes.ts";
import stocksRoutes from "./stocks.routes.ts";

const router = Router();

router.use("/health", healthRoutes);
router.use("/stocks", stocksRoutes);
router.use("/predict", predictionsRoutes);
router.use("/sentiment", sentimentRoutes);
router.use("/compare", comparisonRoutes);

export default router;