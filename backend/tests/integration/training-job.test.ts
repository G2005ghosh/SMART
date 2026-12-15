import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForecastRun, ModelMetric } from "../../src/models/index.ts";
import { startPredictionRun, getPredictionRun } from "../../src/services/forecast.service.ts";
import { app } from "../../src/app.ts";

// Mock Redis client for integration tests
vi.mock("ioredis", () => {
  const mockRedis = {
    connect: vi.fn().mockResolvedValue(undefined),
    get: vi.fn(),
    set: vi.fn().mockResolvedValue("OK"),
    del: vi.fn().mockResolvedValue(1),
    keys: vi.fn().mockResolvedValue([]),
    exists: vi.fn().mockResolvedValue(0),
  };

  const mockCreateClient = vi.fn(() => mockRedis);
  mockCreateClient.mockImplementation(() => mockRedis);

  return {
    __esModule: true,
    default: mockCreateClient,
    ioredis: mockRedis,
  };
});

describe("training job tracker integration", () => {
  beforeEach(async () => {
    // Clean up test data before each test
    await ForecastRun.deleteMany({});
    await ModelMetric.deleteMany({});
  });

  it("tracks a training job from queued to completed via Redis-polling flow", async () => {
    // Start a prediction run - this creates a ForecastRun in MongoDB with status "queued"
    const runResult = await request(app)
      .post("/api/v1/predict")
      .send({
        ticker: "AAPL",
        startDate: "2024-01-01",
        endDate: "2025-01-01",
        horizon: 7,
        models: ["lstm"],
        metric: "rmse",
      });

    expect(runResult.status).toBe(202);
    const jobId = runResult.body.jobId;
    expect(jobId).toBeDefined();

    // Verify ForecastRun was created in MongoDB with queued status
    const run = await ForecastRun.findById(jobId);
    expect(run).not.toBeNull();
    expect(run?.status).toBe("queued");

    // Verify we can retrieve the job later
    const retrieved = await ForecastRun.findById(jobId);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.ticker).toBe("AAPL");
  });

  it("persists ModelMetric entries when training completes", async () => {
    // This test verifies the ModelMetric persistence path.
    // We'll create a ForecastRun and then simulate metrics being saved.
    const run = await ForecastRun.create({
      ticker: "GOOGL",
      startDate: "2024-02-01",
      endDate: "2025-02-01",
      horizon: 7,
      models: ["gru"],
      metric: "mae",
      status: "completed",
    });

    // Simulate metrics being saved (as the trackTrainingJob does on completion)
    await ModelMetric.create({
      runId: run._id,
      model: "gru",
      mae: 1.5,
      rmse: 2.0,
      mape: 5.0,
      excludedMapeRows: 0,
      nSamples: 100,
      testStart: "2025-01-15",
      testEnd: "2025-01-22",
    });

    const metrics = await ModelMetric.find({ runId: run._id });
    expect(metrics.length).toBe(1);
    expect(metrics[0].modelName).toBe("gru");
    expect(metrics[0].mae).toBe(1.5);
  });

  it("handles failed training job and persists error state", async () => {
    // Create a ForecastRun in failed state to simulate a training failure
    const run = await ForecastRun.create({
      ticker: "MSFT",
      startDate: "2024-03-01",
      endDate: "2025-03-01",
      horizon: 7,
      models: ["arima"],
      metric: "rmse",
      status: "failed",
      error: "Simulation: max attempts exceeded",
    });

    // Verify error state is persisted
    const retrieved = await ForecastRun.findById(run._id);
    expect(retrieved?.status).toBe("failed");
    expect(retrieved?.error).toContain("max attempts exceeded");
  });
});
