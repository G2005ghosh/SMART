# SMART ML Methodology

## 1. Why Log Returns for LSTM and GRU

Raw stock prices are non-stationary and strongly autocorrelated. Neural networks trained on raw price levels frequently learn the trivial shortcut $\hat{P}_t \approx P_{t-1}$ ("tomorrow equals today"). To prevent this, `LSTMForecaster` and `GRUForecaster` are trained on **scaled daily log returns**:

$$r_t = \ln\left(\frac{P_t}{P_{t-1}}\right)$$

Predicted log returns $\hat{r}_t$ are converted back to price levels via $\hat{P}_t = P_{t-1} \exp(\hat{r}_t)$ for evaluation and display.

## 2. Network Architecture & Reproducibility

- **Sequence length**: 60 trading days (adapts gracefully if a shorter series is passed in tests).
- **Architecture**: 2 recurrent layers (64 units → Dropout 0.2 → 32 units) + Dense(1) output, trained with Adam and EarlyStopping (`patience=5`).
- **Reproducibility**: Fixed random seed (`RANDOM_SEED=42`), deterministic chronological splitting, and saved model version tags (`artifacts/models/`).

## 3. Stationarity & ARIMA / ARIMAX

- **ADF Test**: `check_stationarity()` runs the Augmented Dickey-Fuller test on the **training split only** to determine differencing order $d \in \{0, 1, 2\}$.
- **Order Selection**: $(p, d, q)$ is chosen by minimizing AIC on the training series only.
- **ARIMAX**: Uses `SARIMAX` with **one-day lagged daily sentiment** (`sentiment_lag_1`) as an exogenous regressor and reports the fitted `sentiment_coefficient`.

## 4. Data-Leakage Prevention

1. **Chronological Split**: 70% train / 15% validation / 15% test with zero shuffling.
2. **Train-Only Fitting**: `TrainOnlyScaler`, ADF differencing, and ARIMA order selection are fitted strictly on training data.
3. **Sentiment Alignment**: Articles published after market close (16:00 ET for US, 15:30 IST for NSE/BSE) are shifted to the next trading day, then lagged by 1 trading day (`shift(1)`). Days with no news remain gaps rather than fabricated zeros.
