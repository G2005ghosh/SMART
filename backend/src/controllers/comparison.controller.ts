import { getModelComparison } from "../services/comparison.service.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const compareModels = asyncHandler(async (req, res) => {
  const metric = req.query.metric as "mae" | "rmse" | "mape" | undefined;
  const data = await getModelComparison(req.params.ticker, metric);
  res.json(data);
});
