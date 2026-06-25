import re
from typing import Any

from .indobert import analyze_sentiment
from .risk_score import calculate_risk_score


def normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def match_terms(text: str, terms: list[str]) -> list[str]:
    lower_text = text.lower()
    return sorted(
        {term for term in terms if term and term.lower() in lower_text},
        key=str.lower,
    )


def calculate_relevance(text: str, cluster_config: dict[str, Any], matched_keywords: list[str]) -> float:
    terms = [
        *cluster_config.get("queries", []),
        *cluster_config.get("trigger_words", []),
    ]
    matched_count = len(match_terms(text, terms))
    if matched_count == 0 and not matched_keywords:
        return 0.0
    return min(1.0, max(0.6, 0.55 + (matched_count * 0.1)))


def analysis_sentence(
    risk_result: dict[str, Any],
    matched_red_flags: list[str],
    matched_orange_flags: list[str],
    matched_yellow_flags: list[str],
    sentiment: dict[str, Any],
) -> str:
    flags = matched_red_flags or matched_orange_flags or matched_yellow_flags
    parts = []
    if flags:
        parts.append(f"Mengandung flag '{flags[0]}'")
    label = sentiment.get("label", "unknown")
    score = float(sentiment.get("score", 0.0) or 0.0)
    if label != "unknown":
        parts.append(f"sentimen {label} ({score:.2f})")
    parts.append(f"risk score {risk_result['risk_score']}")
    return " dan ".join(parts) + f". Detail: {risk_result['reason']}"


def analyze_item(item: dict[str, Any], cluster_config: dict[str, Any]) -> dict[str, Any]:
    title = normalize_text(item.get("title", ""))
    summary = normalize_text(item.get("summary", ""))
    source = normalize_text(item.get("source", ""))
    text = normalize_text(f"{title}. {summary}")

    matched_keywords = match_terms(
        text,
        [*cluster_config.get("queries", []), *cluster_config.get("trigger_words", [])],
    )
    matched_red_flags = match_terms(text, cluster_config.get("red_flags", []))
    matched_orange_flags = match_terms(text, cluster_config.get("orange_flags", []))
    matched_yellow_flags = match_terms(text, cluster_config.get("yellow_flags", []))
    matched_flags = [*matched_red_flags, *matched_orange_flags, *matched_yellow_flags]

    sentiment = analyze_sentiment(text)
    relevance_score = calculate_relevance(text, cluster_config, matched_keywords)
    risk_result = calculate_risk_score(
        cluster_id=cluster_config.get("id", item.get("cluster", "")),
        sentiment=sentiment,
        relevance_score=relevance_score,
        matched_keywords=matched_keywords,
        matched_red_flags=matched_red_flags,
        matched_orange_flags=matched_orange_flags,
        matched_yellow_flags=matched_yellow_flags,
        source=source,
    )

    return {
        "sentiment": sentiment,
        "relevance_score": relevance_score,
        "risk_score": risk_result["risk_score"],
        "flag_level": risk_result["flag_level"],
        "matched_keywords": matched_keywords,
        "matched_flags": matched_flags,
        "matched_red_flags": matched_red_flags,
        "matched_orange_flags": matched_orange_flags,
        "matched_yellow_flags": matched_yellow_flags,
        "analysis_reason": analysis_sentence(
            risk_result,
            matched_red_flags,
            matched_orange_flags,
            matched_yellow_flags,
            sentiment,
        ),
    }
