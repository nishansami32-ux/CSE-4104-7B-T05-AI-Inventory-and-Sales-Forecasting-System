"""
Veltory forecasting service.

Run locally:
    python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

POST /forecast
{
  "series": [{ "date": "2026-11-01", "value": 12 }, ...],
  "horizon": 14
}

Response:
{
  "forecast": [{ "date": "2026-11-29", "value": 13.4 }, ...],
  "method": "holt-winters-additive",
  "points": 90,
  "meanDaily": 11.7
}
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .forecast import forecast_series

app = FastAPI(
    title="Veltory Forecasting Service",
    version="1.0.0",
    description="Holt-Winters demand forecasting for Veltory inventory.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class Point(BaseModel):
    date: str
    value: float = 0


class ForecastRequest(BaseModel):
    series: list[Point] = Field(default_factory=list)
    horizon: int = Field(default=14, ge=1, le=120)


@app.get("/health")
def health() -> dict:
    return {"ok": True, "service": "veltory-forecast", "model": "holt-winters"}


@app.post("/forecast")
def forecast(payload: ForecastRequest) -> dict:
    result = forecast_series(
        [point.model_dump() for point in payload.series],
        payload.horizon,
    )
    return {"ok": True, **result}
