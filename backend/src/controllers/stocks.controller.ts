import { Request, Response } from "express";
import {
  getStockHistory,
  getStockSummary,
  searchStocks,
} from "../services/marketData.service.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const search = asyncHandler(async (req: Request, res: Response) => {
  const query = typeof req.query.q === "string" ? req.query.q : "";
  const data = await searchStocks(query);
  res.json(data);
});

export const history = asyncHandler(async (req: Request, res: Response) => {
  const { ticker } = req.params;
  const { start, end } = req.query;
  const data = await getStockHistory(ticker, start as string | undefined, end as string | undefined);
  res.json(data);
});

export const summary = asyncHandler(async (req: Request, res: Response) => {
  const { ticker } = req.params;
  const data = await getStockSummary(ticker);
  res.json(data);
});
