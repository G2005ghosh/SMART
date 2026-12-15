import { z } from "zod";

const tickerRegex = /^[A-Za-z0-9.\-^=]{1,20}$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const tickerParamSchema = z.object({
  ticker: z
    .string()
    .trim()
    .regex(tickerRegex, "Invalid ticker symbol format")
    .transform((v) => v.toUpperCase()),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required").max(60),
});

export const historyQuerySchema = z
  .object({
    start: z.string().regex(isoDateRegex, "start must be YYYY-MM-DD").optional(),
    end: z.string().regex(isoDateRegex, "end must be YYYY-MM-DD").optional(),
  })
  .refine(
    (data) => !data.start || !data.end || data.start < data.end,
    { message: "start date must be earlier than end date" }
  );