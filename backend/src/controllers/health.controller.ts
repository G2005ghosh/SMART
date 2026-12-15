import mongoose from "mongoose";
import { mlClient } from "../services/mlClient.service.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const getHealth = asyncHandler(async (_req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  let mlStatus = "unreachable";
  try {
    const ml = await mlClient.health();
    mlStatus = ml.status || "ok";
  } catch {
    mlStatus = "unreachable";
  }

  res.json({
    status: "ok",
    service: "smart-backend",
    version: "0.1.0",
    database: dbState,
    mlService: mlStatus,
  });
});