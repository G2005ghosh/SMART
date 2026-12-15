"""Stationarity testing (ADF) and differencing order selection on train data only."""

from dataclasses import dataclass

import numpy as np
import pandas as pd
from statsmodels.tsa.stattools import adfuller


@dataclass
class StationarityResult:
    """Result of Augmented Dickey-Fuller stationarity check."""

    adf_statistic: float
    p_value: float
    is_stationary: bool
    recommended_d: int


def check_stationarity(
    series: pd.Series | np.ndarray,
    significance_level: float = 0.05,
    max_d: int = 2,
) -> StationarityResult:
    """Run ADF test on a training series and determine differencing order `d`."""
    s = pd.Series(series).dropna().astype(float)
    if len(s) < 12 or float(s.std()) == 0.0:
        return StationarityResult(
            adf_statistic=0.0,
            p_value=1.0,
            is_stationary=False,
            recommended_d=1,
        )

    first_stat = 0.0
    first_p = 1.0
    current = s.copy()

    for d in range(max_d + 1):
        if len(current) < 10 or float(current.std()) == 0.0:
            break
        stat, p_val, *_ = adfuller(current, autolag="AIC")
        if d == 0:
            first_stat = float(stat)
            first_p = float(p_val)
        if p_val < significance_level:
            return StationarityResult(
                adf_statistic=first_stat,
                p_value=first_p,
                is_stationary=(d == 0),
                recommended_d=d,
            )
        current = current.diff().dropna()

    return StationarityResult(
        adf_statistic=first_stat,
        p_value=first_p,
        is_stationary=False,
        recommended_d=min(1, max_d),
    )
