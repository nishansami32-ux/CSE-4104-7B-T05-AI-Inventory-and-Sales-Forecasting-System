"""
Veltory demand-forecasting models.

The backend sends a daily units-sold series and a horizon; this module returns
a forecast. Holt-Winters (statsmodels) is used when there is enough history,
with a seasonal moving-average fallback so the endpoint never 500s.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Iterable

import numpy as np
import pandas as pd

MIN_POINTS_FOR_HOLT_WINTERS = 21
SEASON_LENGTH = 7


def _to_frame(series: Iterable[dict]) -> pd.DataFrame:
    rows = []
    for point in series:
        raw_date = point.get("date")
        if isinstance(raw_date, (datetime, date)):
            day = pd.Timestamp(raw_date).normalize()
        else:
            day = pd.Timestamp(str(raw_date)).normalize()
        rows.append({"date": day, "value": max(0.0, float(point.get("value") or 0))})

    if not rows:
        return pd.DataFrame(columns=["date", "value"])

    frame = pd.DataFrame(rows).groupby("date", as_index=False)["value"].sum()
    full_index = pd.date_range(frame["date"].min(), frame["date"].max(), freq="D")
    frame = frame.set_index("date").reindex(full_index, fill_value=0.0)
    frame.index.name = "date"
    return frame.reset_index()


def _future_dates(last_date: pd.Timestamp, horizon: int) -> list[pd.Timestamp]:
    return [last_date + timedelta(days=offset) for offset in range(1, horizon + 1)]


def _seasonal_moving_average(values: np.ndarray, horizon: int, last_date: pd.Timestamp) -> list[dict]:
    recent = values[-14:] if len(values) >= 14 else values
    mean = float(np.mean(recent)) if len(recent) else 0.0

    last7 = values[-7:]
    prev7 = values[-14:-7]
    trend = 0.0
    if len(last7) == 7 and len(prev7) == 7:
        trend = (float(np.sum(last7)) - float(np.sum(prev7))) / 7.0

    weekday_totals = np.zeros(SEASON_LENGTH)
    weekday_counts = np.zeros(SEASON_LENGTH)
    for index, value in enumerate(values):
        weekday = (last_date - timedelta(days=len(values) - 1 - index)).weekday()
        weekday_totals[weekday] += float(value)
        weekday_counts[weekday] += 1

    global_mean = float(np.mean(values)) if len(values) else 0.0
    forecast = []
    for step, day in enumerate(_future_dates(last_date, horizon), start=1):
        seasonal = 1.0
        if global_mean > 0 and weekday_counts[day.weekday()] >= 2:
            seasonal = (weekday_totals[day.weekday()] / weekday_counts[day.weekday()]) / global_mean
        raw = (mean + trend * step * 0.35) * seasonal
        forecast.append({"date": day.strftime("%Y-%m-%d"), "value": round(max(0.0, raw), 1)})
    return forecast


def _holt_winters(values: np.ndarray, horizon: int, last_date: pd.Timestamp) -> list[dict] | None:
    try:
        from statsmodels.tsa.holtwinters import ExponentialSmoothing
    except Exception:  # statsmodels not installed
        return None

    if len(values) < MIN_POINTS_FOR_HOLT_WINTERS:
        return None

    # A zero-variance series has nothing to model.
    if float(np.std(values)) < 1e-9:
        return [
            {"date": day.strftime("%Y-%m-%d"), "value": round(max(0.0, float(values[-1])), 1)}
            for day in _future_dates(last_date, horizon)
        ]

    for seasonal in ("add", "mul"):
        for damped in (True, False):
            try:
                model = ExponentialSmoothing(
                    values,
                    trend="add",
                    seasonal=seasonal,
                    seasonal_periods=SEASON_LENGTH,
                    damped_trend=damped,
                    initialization_method="estimated",
                )
                fitted = model.fit(optimized=True, use_brute=False)
                predicted = np.asarray(fitted.forecast(horizon), dtype=float)
                if not np.all(np.isfinite(predicted)):
                    continue
                return [
                    {"date": day.strftime("%Y-%m-%d"), "value": round(max(0.0, float(value)), 1)}
                    for day, value in zip(_future_dates(last_date, horizon), predicted)
                ]
            except Exception:
                continue

    return None


def forecast_series(series: Iterable[dict], horizon: int = 14) -> dict:
    horizon = max(1, min(int(horizon or 14), 120))
    frame = _to_frame(series)

    if frame.empty:
        today = pd.Timestamp.utcnow().normalize()
        return {
            "forecast": [{"date": day.strftime("%Y-%m-%d"), "value": 0.0} for day in _future_dates(today, horizon)],
            "method": "empty-series",
            "points": 0,
        }

    values = frame["value"].to_numpy(dtype=float)
    last_date = pd.Timestamp(frame["date"].iloc[-1])

    predicted = _holt_winters(values, horizon, last_date)
    method = "holt-winters-additive"
    if predicted is None:
        predicted = _seasonal_moving_average(values, horizon, last_date)
        method = "seasonal-moving-average"

    return {
        "forecast": predicted,
        "method": method,
        "points": int(len(values)),
        "meanDaily": round(float(np.mean(values)), 2),
    }
