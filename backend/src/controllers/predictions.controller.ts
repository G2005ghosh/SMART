import { ApiError } from "../middleware/errorHandler.ts";
import { getPredictionRun, startPredictionRun } from "../services/forecast.service.ts";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.ts";

const jobIdSchema = z.object({
  jobId: z.string().trim().regex(/^[a-fA-F0-9]{24}$/, "Invalid jobId format"),
});

export const createPrediction = asyncHandler(async (req, res) => {
  const result = await startPredictionRun(req.body);
  res.status(result.cached ? 200 : 202).json(result);
});

export const getPrediction = asyncHandler(async (req, res) => {
  const result = jobIdSchema.safeParse({ jobId: req.params.jobId });
  if (!result.success) {
    throw new ApiError(400, result.error.issues[0].message, "VALIDATION_ERROR");
  }
  const run = await getPredictionRun(result.data.jobId);
  if (!run) {
    throw new ApiError(404, `Forecast run '${result.data.jobId}' not found.`, "JOB_NOT_FOUND");
  }
  res.json(run);
});