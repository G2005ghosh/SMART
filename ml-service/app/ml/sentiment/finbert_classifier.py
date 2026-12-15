"""FinBERT financial sentiment classifier."""

from dataclasses import dataclass

from app.core.exceptions import DataUnavailableError


@dataclass
class SentimentPrediction:
    """Single article sentiment prediction."""

    label: str
    positive: float
    negative: float
    neutral: float
    net_score: float


class FinBertClassifier:
    """Lazy-loading wrapper around ProsusAI/finbert."""

    def __init__(self, model_name: str = "ProsusAI/finbert") -> None:
        self.model_name = model_name
        self._tokenizer = None
        self._model = None

    def _load(self) -> None:
        if self._tokenizer is not None and self._model is not None:
            return
        try:
            from transformers import AutoModelForSequenceClassification, AutoTokenizer

            self._tokenizer = AutoTokenizer.from_pretrained(self.model_name)
            self._model = AutoModelForSequenceClassification.from_pretrained(self.model_name)
            self._model.eval()
        except Exception as exc:
            raise DataUnavailableError(
                f"Failed to load FinBERT model '{self.model_name}': {exc}"
            ) from exc

    def classify_batch(self, texts: list[str], batch_size: int = 16) -> list[SentimentPrediction]:
        """Classify a list of financial news texts into positive/negative/neutral scores."""
        if not texts:
            return []

        self._load()
        import torch

        results: list[SentimentPrediction] = []
        id2label = {int(k): str(v).lower() for k, v in self._model.config.id2label.items()}

        for start in range(0, len(texts), batch_size):
            batch = [t.strip() or "neutral" for t in texts[start : start + batch_size]]
            inputs = self._tokenizer(
                batch,
                padding=True,
                truncation=True,
                max_length=256,
                return_tensors="pt",
            )
            with torch.no_grad():
                outputs = self._model(**inputs)
                probs = torch.softmax(outputs.logits, dim=-1).cpu().tolist()

            for row in probs:
                scores = {"positive": 0.0, "negative": 0.0, "neutral": 0.0}
                for idx, prob in enumerate(row):
                    lbl = id2label.get(idx, "neutral")
                    if lbl in scores:
                        scores[lbl] = float(prob)
                best_label = max(scores, key=scores.get)
                results.append(
                    SentimentPrediction(
                        label=best_label,
                        positive=scores["positive"],
                        negative=scores["negative"],
                        neutral=scores["neutral"],
                        net_score=scores["positive"] - scores["negative"],
                    )
                )
        return results
