import swaggerUi from "swagger-ui-express";
import { Express } from "express";
import { env } from "./env.ts";

/**
 * OpenAPI 3.0 specification for SMART API.
 * Generated from JSDoc annotations in routes.
 */
const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "SMART API",
    version: "1.0.0",
    description: "Stock Market Analysis and Research API",
    contact: {
      name: "SMART Team",
    },
  },
  servers: [
    {
      url: `http://localhost:${env.BACKEND_PORT}/api/v1`,
      description: "Development server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
            },
          },
        },
      },
      HealthResponse: {
        type: "object",
        properties: {
          status: { type: "string", example: "ok" },
          service: { type: "string", example: "smart-backend" },
          version: { type: "string", example: "0.1.0" },
          database: { type: "string", enum: ["connected", "disconnected"] },
          mlService: { type: "string" },
        },
      },
      StockSearchResult: {
        type: "object",
        properties: {
          ticker: { type: "string" },
          name: { type: "string" },
          exchange: { type: "string" },
        },
      },
      PriceRow: {
        type: "object",
        properties: {
          date: { type: "string", format: "date" },
          open: { type: "number" },
          high: { type: "number" },
          low: { type: "number" },
          close: { type: "number" },
          adjClose: { type: "number" },
          volume: { type: "integer" },
        },
      },
      PriceHistoryResponse: {
        type: "object",
        properties: {
          ticker: { type: "string" },
          prices: { type: "array", items: { $ref: "#/components/schemas/PriceRow" } },
          count: { type: "integer" },
        },
      },
      SentimentScore: {
        type: "object",
        properties: {
          date: { type: "string", format: "date" },
          netScore: { type: "number" },
          positive: { type: "number" },
          negative: { type: "number" },
          articleCount: { type: "integer" },
        },
      },
      SentimentResponse: {
        type: "object",
        properties: {
          ticker: { type: "string" },
          scores: { type: "array", items: { $ref: "#/components/schemas/SentimentScore" } },
        },
      },
      PredictionRequest: {
        type: "object",
        required: ["ticker", "startDate", "endDate", "models"],
        properties: {
          ticker: { type: "string", example: "AAPL" },
          startDate: { type: "string", format: "date", example: "2023-01-01" },
          endDate: { type: "string", format: "date", example: "2023-12-31" },
          horizon: { type: "integer", minimum: 1, maximum: 60, default: 7 },
          models: {
            type: "array",
            items: { type: "string", enum: ["lstm", "gru", "arima", "arimax"] },
            minItems: 1,
            default: ["lstm", "gru", "arima", "arimax"],
          },
          metric: { type: "string", enum: ["mae", "rmse", "mape"], default: "rmse" },
        },
      },
      PredictionRunResponse: {
        type: "object",
        properties: {
          jobId: { type: "string" },
          ticker: { type: "string" },
          status: { type: "string", enum: ["queued", "running", "completed", "failed"] },
          cached: { type: "boolean" },
        },
      },
      PredictionRunDetail: {
        type: "object",
        properties: {
          jobId: { type: "string" },
          ticker: { type: "string" },
          startDate: { type: "string", format: "date" },
          endDate: { type: "string", format: "date" },
          horizon: { type: "integer" },
          models: { type: "array", items: { type: "string" } },
          metric: { type: "string" },
          status: { type: "string", enum: ["queued", "running", "completed", "failed"] },
          modelVersion: { type: "string" },
          testWindow: { type: "object" },
          futureDates: { type: "array", items: { type: "string", format: "date" } },
          testPredictions: { type: "object" },
          futureForecasts: { type: "object" },
          modelMetadata: { type: "object" },
          sentimentCoverage: { type: "number" },
          selection: { type: "string" },
          warnings: { type: "array", items: { type: "string" } },
          error: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          metrics: {
            type: "array",
            items: {
              type: "object",
              properties: {
                runId: { type: "string" },
                ticker: { type: "string" },
                model: { type: "string" },
                mae: { type: "number" },
                rmse: { type: "number" },
                mape: { type: "number" },
                excludedMapeRows: { type: "integer" },
                nSamples: { type: "integer" },
                testStart: { type: "string", format: "date" },
                testEnd: { type: "string", format: "date" },
              },
            },
          },
        },
      },
      ComparisonRequest: {
        type: "object",
        properties: {
          ticker: { type: "string" },
          metric: { type: "string", enum: ["mae", "rmse", "mape"], default: "rmse" },
        },
      },
      ComparisonResponse: {
        type: "object",
        properties: {
          ticker: { type: "string" },
          metric: { type: "string" },
          runs: { type: "array", items: { $ref: "#/components/schemas/PredictionRunDetail" } },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/health": {
      get: {
        summary: "Health check",
        tags: ["Health"],
        responses: {
          "200": {
            description: "Service is healthy",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
        },
      },
    },
    "/stocks/search": {
      get: {
        summary: "Search stock tickers",
        tags: ["Stocks"],
        parameters: [
          {
            name: "q",
            in: "query",
            required: true,
            schema: { type: "string", minLength: 1, maxLength: 60 },
            description: "Search query",
          },
        ],
        responses: {
          "200": {
            description: "List of matching tickers",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/StockSearchResult" } },
              },
            },
          },
        },
      },
    },
    "/stocks/{ticker}/history": {
      get: {
        summary: "Get historical price data",
        tags: ["Stocks"],
        parameters: [
          {
            name: "ticker",
            in: "path",
            required: true,
            schema: { type: "string", pattern: "^[A-Za-z0-9.\\-^=]{1,20}$" },
            description: "Stock ticker symbol",
          },
          {
            name: "start",
            in: "query",
            schema: { type: "string", format: "date" },
            description: "Start date (YYYY-MM-DD)",
          },
          {
            name: "end",
            in: "query",
            schema: { type: "string", format: "date" },
            description: "End date (YYYY-MM-DD)",
          },
        ],
        responses: {
          "200": {
            description: "Price history",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PriceHistoryResponse" },
              },
            },
          },
        },
      },
    },
    "/stocks/{ticker}/summary": {
      get: {
        summary: "Get stock summary with latest price",
        tags: ["Stocks"],
        parameters: [
          {
            name: "ticker",
            in: "path",
            required: true,
            schema: { type: "string", pattern: "^[A-Za-z0-9.\\-^=]{1,20}$" },
          },
        ],
        responses: {
          "200": {
            description: "Stock summary",
            content: {
              "application/json": {
                schema: { type: "object" },
              },
            },
          },
        },
      },
    },
    "/sentiment/{ticker}": {
      get: {
        summary: "Get daily sentiment scores",
        tags: ["Sentiment"],
        parameters: [
          {
            name: "ticker",
            in: "path",
            required: true,
            schema: { type: "string", pattern: "^[A-Za-z0-9.\\-^=]{1,20}$" },
          },
        ],
        responses: {
          "200": {
            description: "Sentiment data",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SentimentResponse" },
              },
            },
          },
        },
      },
    },
    "/predict": {
      post: {
        summary: "Create a new prediction training job",
        tags: ["Predictions"],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PredictionRequest" },
            },
          },
        },
        responses: {
          "202": {
            description: "Training job queued",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PredictionRunResponse" },
              },
            },
          },
          "200": {
            description: "Cached result returned",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PredictionRunResponse" },
              },
            },
          },
        },
      },
    },
    "/predict/{jobId}": {
      get: {
        summary: "Get prediction job status and results",
        tags: ["Predictions"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "jobId",
            in: "path",
            required: true,
            schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
            description: "Job ID (MongoDB ObjectId)",
          },
        ],
        responses: {
          "200": {
            description: "Job details",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PredictionRunDetail" },
              },
            },
          },
          "404": {
            description: "Job not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/compare/{ticker}": {
      get: {
        summary: "Compare model performance for a ticker",
        tags: ["Comparison"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "ticker",
            in: "path",
            required: true,
            schema: { type: "string", pattern: "^[A-Za-z0-9.\\-^=]{1,20}$" },
          },
          {
            name: "metric",
            in: "query",
            schema: { type: "string", enum: ["mae", "rmse", "mape"], default: "rmse" },
          },
        ],
        responses: {
          "200": {
            description: "Model comparison results",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ComparisonResponse" },
              },
            },
          },
        },
      },
    },
  },
};

/**
 * Initialize Swagger UI middleware.
 */
export function initSwagger(app: Express) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "SMART API Documentation",
  }));
}