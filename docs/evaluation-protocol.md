# SMART Evaluation Protocol

## Shared Test Window & Walk-Forward Evaluation

All models (LSTM, GRU, ARIMA, ARIMAX) and the Naive Baseline are evaluated on the **same chronological test window** using **one-step-ahead walk-forward predictions**. For ARIMA and ARIMAX, each actual test observation is appended to the state (`append(..., refit=False)`) after forecasting the next step, ensuring statistical models are not unfairly penalized for multi-step drift.

When news sentiment history is shorter than price history, ARIMAX is trained and scored on the sentiment overlap window and its exact coverage dates are reported.

## Metrics

- **MAE** (Mean Absolute Error): $\frac{1}{N}\sum |y_t - \hat{y}_t|$
- **RMSE** (Root Mean Squared Error): $\sqrt{\frac{1}{N}\sum (y_t - \hat{y}_t)^2}$
- **Zero-Safe MAPE** (Mean Absolute Percentage Error): Rows where $y_t = 0$ are excluded to avoid division by zero, and `excluded_mape_rows` is returned explicitly.

## Naive Baseline & Best Model Selection

Every comparison includes `naive_baseline` ($\hat{P}_t = P_{t-1}$). `select_best_model()` ranks the non-baseline models by the user-selected metric (`rmse`, `mae`, or `mape`) and explicitly reports `beats_baseline` (`true` or `false`).
