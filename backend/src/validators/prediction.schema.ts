import { z } from "zod";

const tickerRegex = /^[A-Za-z0-9.\-^=]{1,20}$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const objectIdRegex = /^[a-fA-F0-9]{24}$/;
const allowedModels = z.enum(["lstm", "gru", "arima", "arimax"]);

export const createPredictionSchema = z
  .object({
    ticker: z
      .string()
      .trim()
      .regex(tickerRegex, "Invalid ticker symbol format")
      .transform((v) => v.toUpperCase()),
    startDate: z.string().regex(isoDateRegex, "startDate must be YYYY-MM-DD"),
    endDate: z.string().regex(isoDateRegex, "endDate must be YYYY-MM-DD"),
    horizon: z.coerce.number().int().min(1).max(60).default(7),
    models: z
      .array(allowedModels)
      .min(1, "Select at least one forecasting model")
      .default(["lstm", "gru", "arima", "arimax"]),
    metric: z.enum(["mae", "rmse", "mape"]).default("rmse"),
  })
  .refine((data) => data.startDate < data.endDate, {
    message: "startDate must be earlier than endDate",
  });

export const jobIdParamSchema = z.object({
  jobId: z.string().trim().regex(objectIdRegex, "Invalid jobId format"),
});

export const compareQuerySchema = z.object({
  metric: z.enum(["mae", "rmse", "mape"]).default("rmse"),
});