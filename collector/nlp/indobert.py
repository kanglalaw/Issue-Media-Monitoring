import logging
from typing import Any


MODEL_NAME = "indolem/indobert-base-uncased"
_sentiment_pipeline: Any | None = None
_load_attempted = False
_enabled = True
_model_name = MODEL_NAME

NEGATIVE_TERMS = {
    "ancam",
    "aksi",
    "bermasalah",
    "boikot",
    "cabut",
    "dicabut",
    "demo",
    "dibobol",
    "diblokir",
    "dipotong",
    "disita",
    "error",
    "fraud",
    "gagal",
    "gangguan",
    "hilang",
    "korupsi",
    "likuidasi",
    "macet",
    "melonjak",
    "menolak",
    "mogok",
    "protes",
    "resah",
    "rugi",
    "sita",
    "tutup",
    "tuntut",
}

POSITIVE_TERMS = {
    "bayar",
    "dibayar",
    "klaim",
    "lunas",
    "pemulihan",
    "penyaluran",
    "penguatan",
    "selesai",
    "stabil",
    "tumbuh",
}


def configure_sentiment(enabled: bool = True, model_name: str | None = None) -> None:
    global _enabled, _model_name, _sentiment_pipeline, _load_attempted
    next_model_name = model_name or MODEL_NAME
    if next_model_name != _model_name:
        _sentiment_pipeline = None
        _load_attempted = False
    _enabled = enabled
    _model_name = next_model_name


def load_sentiment_model() -> Any | None:
    global _sentiment_pipeline, _load_attempted

    if not _enabled:
        return None
    if _sentiment_pipeline is not None:
        return _sentiment_pipeline
    if _load_attempted:
        return None

    _load_attempted = True
    try:
        from transformers import pipeline

        _sentiment_pipeline = pipeline(
            "sentiment-analysis",
            model=_model_name,
            tokenizer=_model_name,
        )
        logging.info("IndoBERT sentiment model loaded: %s", _model_name)
        return _sentiment_pipeline
    except Exception as exc:
        logging.warning("Failed to load IndoBERT sentiment model '%s': %s", _model_name, exc)
        return None


def normalize_label(label: str) -> str:
    value = (label or "").strip().lower()
    if value in {"negative", "neutral", "positive"}:
        return value
    if "neg" in value:
        return "negative"
    if "pos" in value:
        return "positive"
    if "neu" in value:
        return "neutral"
    return "unknown"


def analyze_sentiment_with_lexicon(text: str) -> dict[str, Any]:
    lowered = text.lower()
    negative_hits = sorted(term for term in NEGATIVE_TERMS if term in lowered)
    positive_hits = sorted(term for term in POSITIVE_TERMS if term in lowered)

    if negative_hits and len(negative_hits) >= len(positive_hits):
        score = min(0.95, 0.58 + (len(negative_hits) * 0.08))
        return {
            "label": "negative",
            "score": score,
            "model": f"{_model_name}+rule-based-id-lexicon",
            "available": False,
            "matched_terms": negative_hits,
        }
    if positive_hits:
        score = min(0.9, 0.56 + (len(positive_hits) * 0.08))
        return {
            "label": "positive",
            "score": score,
            "model": f"{_model_name}+rule-based-id-lexicon",
            "available": False,
            "matched_terms": positive_hits,
        }
    return {
        "label": "neutral",
        "score": 0.55,
        "model": f"{_model_name}+rule-based-id-lexicon",
        "available": False,
        "matched_terms": [],
    }


def analyze_sentiment(text: str) -> dict[str, Any]:
    cleaned_text = " ".join((text or "").split())
    if not cleaned_text:
        return {
            "label": "neutral",
            "score": 0.0,
            "model": f"{_model_name}+rule-based-id-lexicon",
            "available": False,
        }

    model = load_sentiment_model()
    if model is None:
        return analyze_sentiment_with_lexicon(cleaned_text)

    try:
        result = model(cleaned_text[:1600], truncation=True, max_length=512)[0]
        label = normalize_label(result.get("label", ""))
        if label == "unknown":
            logging.warning(
                "Sentiment model '%s' returned unsupported label '%s'. Using lexicon fallback.",
                _model_name,
                result.get("label", ""),
            )
            return analyze_sentiment_with_lexicon(cleaned_text)
        return {
            "label": label,
            "score": float(result.get("score", 0.0)),
            "model": _model_name,
            "available": True,
        }
    except Exception as exc:
        logging.warning("IndoBERT sentiment analysis failed: %s", exc)
        return analyze_sentiment_with_lexicon(cleaned_text)
