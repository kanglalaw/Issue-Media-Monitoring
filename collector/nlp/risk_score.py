import re
from typing import Any


OFFICIAL_SOURCES = ["OJK", "LPS", "BI", "Kemenkeu", "Kemendagri", "BKN", "KemenPAN"]
NATIONAL_MEDIA = [
    "Kompas",
    "Detik",
    "CNBC",
    "Tempo",
    "CNN Indonesia",
    "Bisnis",
    "Kontan",
    "Republika",
]


def contains_any(text: str, words: list[str]) -> bool:
    lower_text = text.lower()
    return any(word.lower() in lower_text for word in words)


def source_contains_any(source: str, words: list[str]) -> bool:
    normalized = source.lower()
    for word in words:
      escaped = re.escape(word.lower())
      if re.search(rf"(^|[^a-z0-9]){escaped}([^a-z0-9]|$)", normalized):
          return True
    return False


def flag_level_from_score(score: int) -> str:
    if score >= 85:
        return "red"
    if score >= 70:
        return "orange"
    if score >= 45:
        return "yellow"
    return "green"


def calculate_risk_score(
    cluster_id: str,
    sentiment: dict[str, Any],
    relevance_score: float,
    matched_keywords: list[str],
    matched_red_flags: list[str],
    matched_orange_flags: list[str],
    matched_yellow_flags: list[str],
    source: str,
) -> dict[str, Any]:
    score = 10
    reasons = ["Base score 10"]

    keyword_score = min(len(matched_keywords) * 5, 20)
    if keyword_score:
        score += keyword_score
        reasons.append(f"{len(matched_keywords)} matched keyword (+{keyword_score})")

    if matched_red_flags:
        score += 50
        reasons.append("red flag: " + ", ".join(matched_red_flags))
    elif matched_orange_flags:
        score += 35
        reasons.append("orange flag: " + ", ".join(matched_orange_flags))
    elif matched_yellow_flags:
        score += 20
        reasons.append("yellow flag: " + ", ".join(matched_yellow_flags))

    sentiment_label = sentiment.get("label", "unknown")
    sentiment_score = float(sentiment.get("score", 0.0) or 0.0)
    if sentiment_label == "negative":
        if sentiment_score >= 0.8:
            score += 20
            reasons.append("sentimen negatif tinggi (+20)")
        elif sentiment_score >= 0.6:
            score += 15
            reasons.append("sentimen negatif sedang (+15)")
        else:
            score += 10
            reasons.append("sentimen negatif rendah (+10)")
    elif sentiment_label == "neutral":
        score += 5
        reasons.append("sentimen netral (+5)")

    relevance_points = int(max(0.0, min(relevance_score, 1.0)) * 20)
    score += relevance_points
    reasons.append(f"relevance {relevance_score:.2f} (+{relevance_points})")

    signal_text = " ".join(
        [*matched_keywords, *matched_red_flags, *matched_orange_flags, *matched_yellow_flags]
    )
    if cluster_id == "bpr" and matched_red_flags:
        score += 10
        reasons.append("sensitivitas BPR red flag (+10)")
    elif cluster_id == "property_tax" and contains_any(signal_text, ["demo", "protes", "menolak", "warga"]):
        score += 10
        reasons.append("sensitivitas PBB/properti (+10)")
    elif cluster_id == "desa_asn" and contains_any(signal_text, ["demo", "aksi", "nasional", "tuntut"]):
        score += 10
        reasons.append("sensitivitas desa/ASN (+10)")
    elif cluster_id == "himbara" and contains_any(
        signal_text,
        ["saldo hilang", "rekening diblokir", "bansos", "KUR"],
    ):
        score += 10
        reasons.append("sensitivitas Himbara (+10)")

    if source_contains_any(source, OFFICIAL_SOURCES):
        score += 10
        reasons.append("source resmi (+10)")
    elif source_contains_any(source, NATIONAL_MEDIA):
        score += 5
        reasons.append("source media nasional (+5)")

    final_score = min(score, 100)
    return {
        "risk_score": final_score,
        "flag_level": flag_level_from_score(final_score),
        "reason": "; ".join(reasons),
    }
