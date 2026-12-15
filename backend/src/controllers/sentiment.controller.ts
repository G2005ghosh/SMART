import { getTickerSentiment } from "../services/news.service.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const getSentiment = asyncHandler(async (req, res) => {
  const data = await getTickerSentiment(req.params.ticker);
  res.json(data);
});