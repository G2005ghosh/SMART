"""Best-model selection and naive-baseline comparison."""

from dataclasses import dataclass

from app.ml.evaluation.walk_forward import ModelEvaluationResult


@dataclass
class SelectionSummary:
    """Outcome of comparing trained models against the naive baseline."""

    metric: str
    best_model: str | None
    beats_baseline: bool
    baseline_value: float | None
    best_value: float | None


def select_best_model(
    results: list[ModelEvaluationResult],
    metric: str = "rmse",
) -> SelectionSummary:
    """Select the non-baseline model with the lowest error for `metric`."""
    metric_key = metric.lower()
    if metric_key not in {"mae", "rmse", "mape"}:
        raise ValueError(f"Unsupported metric: {metric}")

    baseline_res = next((r for r in results if r.model == "naive_baseline"), None)
    baseline_val = getattr(baseline_res.metrics, metric_key) if baseline_res else None

    candidates = [
        r
        for r in results
        if r.model != "naive_baseline" and getattr(r.metrics, metric_key) is not None
    ]
    if not candidates:
        return SelectionSummary(
            metric=metric_key,
            best_model=None,
            beats_baseline=False,
            baseline_value=baseline_val,
            best_value=None,
        )

    best = min(candidates, key=lambda r: float(getattr(r.metrics, metric_key)))
    best_val = float(getattr(best.metrics, metric_key))
    beats = baseline_val is not None and best_val < float(baseline_val)

    return SelectionSummary(
        metric=metric_key,
        best_model=best.model,
        beats_baseline=beats,
        baseline_value=float(baseline_val) if baseline_val is not None else None,
        best_value=best_val,
    )
