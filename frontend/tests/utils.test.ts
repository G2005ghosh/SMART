import { describe, it, expect } from "vitest";
import {
  formatNumber,
  formatCurrency,
  formatPercent,
  formatDate,
  formatDateShort,
} from "../src/utils/format";
import { MODEL_META, getModelColor, getModelLabel } from "../src/utils/modelColors";

describe("Utility functions", () => {
  describe("format", () => {
    it("should format numbers correctly", () => {
      expect(formatNumber(1234.5)).toBe("1,234.50");
      expect(formatNumber(null)).toBe("—");
    });

    it("should format currency and percent with signs", () => {
      expect(formatCurrency(210.5)).toBe("$210.50");
      expect(formatCurrency(-12)).toBe("-$12.00");
      expect(formatPercent(3.69)).toBe("+3.69%");
      expect(formatPercent(-1.5)).toBe("-1.50%");
    });

    it("should format dates correctly", () => {
      expect(formatDate("2026-08-09T00:00:00Z")).toBe("2026-08-09");
      expect(formatDateShort("2026-12-04")).toBe("Dec 4");
      expect(formatDateShort("2026-12-04", true)).toBe("Dec 4, 2026");
      expect(formatDate("not-a-date")).toBe("—");
    });
  });

  describe("modelColors", () => {
    it("should return valid model colors", () => {
      expect(Object.keys(MODEL_META)).toContain("lstm");
      expect(getModelColor("lstm", false)).toBe(MODEL_META.lstm.light);
      expect(getModelColor("lstm", true)).toBe(MODEL_META.lstm.dark);
      expect(getModelLabel("gru")).toBe("GRU");
      expect(getModelLabel("naive")).toBe("Naive Baseline");
    });
  });
});
