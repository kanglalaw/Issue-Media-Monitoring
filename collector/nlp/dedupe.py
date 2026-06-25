import re
from difflib import SequenceMatcher
from typing import Any

try:
    from rapidfuzz import fuzz
except ImportError:  # Keeps the scraper usable before requirements are installed.
    fuzz = None


STOPWORDS = {
    "yang",
    "dan",
    "di",
    "ke",
    "dari",
    "dalam",
    "untuk",
    "pada",
    "dengan",
    "terkait",
    "kasus",
    "berita",
}

IMPORTANT_KEYWORDS = [
    "bpr",
    "bprs",
    "ojk",
    "lps",
    "himbara",
    "bri",
    "bni",
    "btn",
    "mandiri",
    "pbb",
    "njop",
    "kades",
    "kepala",
    "desa",
    "asn",
    "pppk",
    "honorer",
]

IMPORTANT_PHRASES = [
    "bprs gp medan",
    "bank dalam resolusi",
    "cabut izin",
    "saldo hilang",
    "pbb naik",
    "njop naik",
    "kepala desa",
    "pppk paruh waktu",
]


def slug(value: str) -> str:
    return re.sub(r"_+", "_", re.sub(r"[^a-z0-9]+", "_", value.lower())).strip("_")


def normalize_title(title: str) -> str:
    title_without_source = re.split(r"\s+-\s+", title or "", maxsplit=1)[0]
    lowered = title_without_source.lower()
    without_punctuation = re.sub(r"[^a-z0-9\s]", " ", lowered)
    words = [
        word
        for word in re.sub(r"\s+", " ", without_punctuation).strip().split(" ")
        if word and word not in STOPWORDS
    ]
    return " ".join(words)


def extract_significant_terms(title: str) -> list[str]:
    normalized = normalize_title(title)
    terms: list[str] = []

    for phrase in IMPORTANT_PHRASES:
        if phrase in normalized:
            terms.append(phrase)

    for number in re.findall(r"\b\d+\b", normalized):
        terms.append(number)

    for keyword in IMPORTANT_KEYWORDS:
        if re.search(rf"\b{re.escape(keyword)}\b", normalized):
            terms.append(keyword)

    # Preserve a few capitalized entities from the original title, e.g. GP Medan.
    for entity in re.findall(r"\b[A-Z][A-Za-z0-9]{1,}(?:\s+[A-Z][A-Za-z0-9]{1,}){0,2}\b", title or ""):
        entity_lower = entity.lower()
        if entity_lower not in {"ojk", "lps", "bpr", "bprs", "pbb", "asn", "pppk"}:
            terms.append(entity_lower)

    return sorted(set(terms), key=lambda term: (0 if any(char.isdigit() for char in term) else 1, term))


def make_event_key(item: dict[str, Any], cluster_id: str) -> str:
    title = item.get("title", "")
    terms = extract_significant_terms(title)

    phrase_terms = [term for term in terms if " " in term]
    number_terms = [term for term in terms if term.isdigit()]
    keyword_terms = [term for term in terms if term not in phrase_terms and not term.isdigit()]
    selected_terms = [*keyword_terms[:5], *phrase_terms[:3], *number_terms[:3]]

    if len(selected_terms) < 2:
        selected_terms = normalize_title(title).split(" ")[:8]

    return f"{cluster_id}:" + ":".join(slug(term) for term in selected_terms if term)


def title_similarity(title_a: str, title_b: str) -> float:
    normalized_a = normalize_title(title_a)
    normalized_b = normalize_title(title_b)
    if not normalized_a or not normalized_b:
        return 0.0
    if fuzz is not None:
        return float(fuzz.token_set_ratio(normalized_a, normalized_b))
    return SequenceMatcher(None, normalized_a, normalized_b).ratio() * 100


def significant_overlap(item_a: dict[str, Any], item_b: dict[str, Any]) -> set[str]:
    terms_a = set(item_a.get("significant_terms") or extract_significant_terms(item_a.get("title", "")))
    terms_b = set(item_b.get("significant_terms") or extract_significant_terms(item_b.get("title", "")))
    return terms_a.intersection(terms_b)


def has_same_number_and_entity(item_a: dict[str, Any], item_b: dict[str, Any]) -> bool:
    terms_a = set(item_a.get("significant_terms") or extract_significant_terms(item_a.get("title", "")))
    terms_b = set(item_b.get("significant_terms") or extract_significant_terms(item_b.get("title", "")))
    shared_numbers = {term for term in terms_a.intersection(terms_b) if term.isdigit()}
    shared_entities = terms_a.intersection(terms_b).difference(shared_numbers)
    return bool(shared_numbers and shared_entities)


def is_related_event(item_a: dict[str, Any], item_b: dict[str, Any]) -> bool:
    if item_a.get("cluster") != item_b.get("cluster"):
        return False

    if title_similarity(item_a.get("title", ""), item_b.get("title", "")) >= 82:
        return True
    if item_a.get("event_key") and item_a.get("event_key") == item_b.get("event_key"):
        return True
    if len(significant_overlap(item_a, item_b)) >= 3:
        return True
    return has_same_number_and_entity(item_a, item_b)
