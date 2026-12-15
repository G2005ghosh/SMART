# PriceChart Refactoring and Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Clean up PriceChart component, resolve import mismatches, and remove dead code.

**Architecture:** Refactor `PriceChart.tsx` to `PriceChart.tsx`, export it cleanly, and update its callers.

**Tech Stack:** React, Recharts, Vite

## Global Constraints
- Do not break existing chart functionality (OHLC, Candlestick, Line modes, indicators, volume).
- Ensure compatibility with case-sensitive filesystems.

---

### Task 1: Rename PriceChart.tsx to PriceChart.tsx and Fix Exports

**Files:**
- Rename: `frontend/src/components/charts/PriceChart.tsx` -> `frontend/src/components/charts/PriceChart.tsx`
- Modify: `frontend/src/components/charts/PriceChart.tsx`

- [ ] **Step 1: Rename the file**
  Move `PriceChart.tsx` to `PriceChart.tsx`.

- [ ] **Step 2: Clean up imports and exports in PriceChart.tsx**
  - Remove unused `ReactNode` and `CSSProperties`.
  - Ensure `export const PriceChart = memo(...)` is properly exported and closed.
  - Remove unused `isControlledIndicators`.
  - Simplify `handleToggleIndicator` to remove the redundant branch.

---

### Task 2: Update Callers to Use Consistent Imports

**Files:**
- Modify: `frontend/src/pages/Overview/OverviewPage.tsx`
- Modify: `frontend/src/pages/StockAnalysis/StockAnalysisPage.tsx`

- [ ] **Step 1: Update OverviewPage.tsx**
  Ensure import matches `../../components/charts/PriceChart.tsx`.

- [ ] **Step 2: Update StockAnalysisPage.tsx**
  Ensure import matches `../../components/charts/PriceChart.tsx`.

---

### Task 3: Verification

- [ ] **Step 1: Verify syntax and build**
  Run Vite build or check for syntax errors.
