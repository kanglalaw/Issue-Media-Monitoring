import hashlib
import json
import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus

import feedparser
import requests
from dateutil import parser as date_parser
from nlp.analyzer import analyze_item
from nlp.dedupe import extract_significant_terms, is_related_event, make_event_key, normalize_title
from nlp.indobert import configure_sentiment


BASE_DIR = Path(__file__).resolve().parent
CONFIG_PATH = BASE_DIR / "config.json"
STATE_PATH = BASE_DIR / "monitor_state.json"
LOG_DIR = BASE_DIR / "logs"
LOG_PATH = LOG_DIR / "scraper.log"


DEFAULT_STATE = {
    "last_run": None,
    "items": [],
    "events": [],
    "alerts": [],
    "stats": {
        "raw_items_total": 0,
        "unique_events_total": 0,
        "duplicate_items_total": 0,
        "alerts_total": 0,
        "analysis_completed_total": 0,
        "analysis_pending_total": 0,
    },
}


def setup_logging() -> None:
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    logging.basicConfig(
        filename=LOG_PATH,
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s",
    )


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def stable_hash(value: str) -> str:
    return hashlib.sha256(value.strip().lower().encode("utf-8")).hexdigest()[:24]


def normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def slug_for_similarity(value: str) -> str:
    normalized = normalize_text(value).lower()
    normalized = re.sub(r"[^a-z0-9\u00c0-\u024f]+", " ", normalized)
    return re.sub(r"\s+", " ", normalized).strip()


def load_config() -> dict[str, Any]:
    if not CONFIG_PATH.exists():
        logging.warning("Missing config file: %s. Running with no clusters.", CONFIG_PATH)
        return {"settings": {}, "clusters": []}

    with CONFIG_PATH.open("r", encoding="utf-8") as file:
        config = json.load(file)

    config.setdefault("settings", {})
    config["settings"].setdefault("enable_indobert_analysis", True)
    config["settings"].setdefault("sentiment_model_name", "indolem/indobert-base-uncased")
    config["settings"].setdefault("max_items_per_run", 50)
    return config


def load_state() -> dict[str, Any]:
    if not STATE_PATH.exists():
        return DEFAULT_STATE.copy()

    try:
        with STATE_PATH.open("r", encoding="utf-8") as file:
            state = json.load(file)
    except json.JSONDecodeError:
        logging.exception("State file is invalid JSON. Starting from empty state.")
        return DEFAULT_STATE.copy()

    return {
        "last_run": state.get("last_run"),
        "items": state.get("items", []),
        "events": state.get("events", []),
        "alerts": state.get("alerts", []),
        "stats": state.get("stats", DEFAULT_STATE["stats"].copy()),
    }


def save_state(state: dict[str, Any]) -> None:
    with STATE_PATH.open("w", encoding="utf-8") as file:
        json.dump(state, file, ensure_ascii=False, indent=2)
        file.write("\n")


def build_google_news_rss_url(query: str) -> str:
    encoded_query = quote_plus(f"{query} when:30d")
    return (
        "https://news.google.com/rss/search"
        f"?q={encoded_query}&hl=id&gl=ID&ceid=ID:id"
    )


def parse_published_at(entry: Any) -> str | None:
    raw_value = entry.get("published") or entry.get("updated")
    if not raw_value:
        return None

    try:
        parsed = date_parser.parse(raw_value)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc).isoformat()
    except (ValueError, TypeError):
        return None


def extract_source(entry: Any) -> str:
    source = entry.get("source", {})
    if isinstance(source, dict) and source.get("title"):
        return normalize_text(source["title"])
    return "Google News"


def fetch_rss(query: str, cluster: dict[str, Any]) -> list[dict[str, Any]]:
    url = build_google_news_rss_url(query)
    fetched_at = utc_now_iso()

    try:
        response = requests.get(
            url,
            timeout=20,
            headers={"User-Agent": "MediaMonitoringIndonesia/0.1"},
        )
        response.raise_for_status()
    except requests.RequestException as exc:
        logging.warning("RSS fetch failed for query '%s': %s", query, exc)
        return []

    feed = feedparser.parse(response.content)
    if feed.bozo:
        logging.warning("RSS parse warning for query '%s': %s", query, feed.bozo_exception)

    items = []
    for entry in feed.entries:
        title = normalize_text(entry.get("title", ""))
        link = normalize_text(entry.get("link", ""))
        if not title or not link:
            continue

        item_id = stable_hash(link or f"{cluster['id']}:{title}")
        items.append(
            {
                "id": item_id,
                "cluster": cluster["id"],
                "title": title,
                "source": extract_source(entry),
                "url": link,
                "published_at": parse_published_at(entry),
                "fetched_at": fetched_at,
                "summary": normalize_text(entry.get("summary", "")),
                "flag_level": "green",
                "risk_score": 0,
                "sentiment_label": "unknown",
                "sentiment_score": 0.0,
                "sentiment_model": "",
                "relevance_score": 0.0,
                "matched_keywords": [],
                "matched_flags": [],
                "analysis_reason": "Pending analysis.",
                "event_id": "",
                "is_duplicate": False,
                "duplicate_group_id": "",
                "normalized_title": normalize_title(title),
                "significant_terms": extract_significant_terms(title),
                "event_key": make_event_key({"title": title}, cluster["id"]),
            }
        )

    return items


def deduplicate_items(
    existing_items: list[dict[str, Any]],
    new_items: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    seen_urls = {item.get("url") for item in existing_items if item.get("url")}
    seen_title_hashes = {
        stable_hash(slug_for_similarity(item.get("title", "")))
        for item in existing_items
        if item.get("title")
    }

    unique_items = []
    for item in new_items:
        title_hash = stable_hash(slug_for_similarity(item.get("title", "")))
        if item.get("url") in seen_urls or title_hash in seen_title_hashes:
            continue

        unique_items.append(item)
        seen_urls.add(item.get("url"))
        seen_title_hashes.add(title_hash)

    return unique_items


def flag_rank(flag_level: str) -> int:
    return {"red": 3, "orange": 2, "yellow": 1, "green": 0}.get(flag_level, 0)


def source_rank(source: str) -> int:
    source_lower = (source or "").lower()
    official = ["ojk", "lps", "bi", "kemenkeu", "kemendagri", "bkn", "kemenpan"]
    national = ["kompas", "detik", "cnbc", "tempo", "cnn indonesia", "bisnis", "kontan", "republika"]
    if any(name in source_lower for name in official):
        return 2
    if any(name in source_lower for name in national):
        return 1
    return 0


def build_alert_from_event(event: dict[str, Any]) -> dict[str, Any]:
    article_count = int(event.get("article_count", 0) or 0)
    reason = event.get("analysis_reason") or f"Event flag {event.get('flag_level', 'green')}"
    if article_count > 1:
        reason = f"Event muncul di {article_count} sumber. {reason}"

    return {
        "id": stable_hash(f"alert:{event['event_id']}"),
        "event_id": event["event_id"],
        "cluster": event["cluster"],
        "title": event["event_title"],
        "source": event.get("source", ""),
        "sources": event.get("sources", []),
        "article_count": article_count,
        "url": event["url"],
        "flag_level": event["flag_level"],
        "risk_score": event.get("risk_score", 0),
        "sentiment_label": event.get("sentiment_label", "unknown"),
        "reason": reason,
        "created_at": utc_now_iso(),
        "published_at": event.get("last_seen_at"),
        "last_seen_at": event.get("last_seen_at"),
    }


def item_has_analysis(item: dict[str, Any]) -> bool:
    return (
        item.get("analysis_reason")
        and item.get("analysis_reason") != "Pending analysis."
        and item.get("sentiment_label") not in {None, "unknown"}
        and isinstance(item.get("risk_score"), int)
    )


def ensure_analysis_fields(item: dict[str, Any]) -> dict[str, Any]:
    item.setdefault("flag_level", "green")
    item.setdefault("risk_score", 0)
    item.setdefault("sentiment_label", "unknown")
    item.setdefault("sentiment_score", 0.0)
    item.setdefault("sentiment_model", "")
    item.setdefault("relevance_score", 0.0)
    item.setdefault("matched_keywords", [])
    item.setdefault("matched_flags", [])
    item.setdefault("analysis_reason", "Pending analysis.")
    item.setdefault("normalized_title", normalize_title(item.get("title", "")))
    item.setdefault("significant_terms", extract_significant_terms(item.get("title", "")))
    item.setdefault("event_key", make_event_key(item, item.get("cluster", "")))
    item.setdefault("event_id", "")
    item.setdefault("is_duplicate", False)
    item.setdefault("duplicate_group_id", "")
    return item


def apply_analysis(item: dict[str, Any], cluster_config: dict[str, Any]) -> dict[str, Any]:
    analysis = analyze_item(item, cluster_config)
    sentiment = analysis["sentiment"]
    item.update(
        {
            "flag_level": analysis["flag_level"],
            "risk_score": analysis["risk_score"],
            "sentiment_label": sentiment.get("label", "unknown"),
            "sentiment_score": sentiment.get("score", 0.0),
            "sentiment_model": sentiment.get("model", ""),
            "relevance_score": analysis["relevance_score"],
            "matched_keywords": analysis["matched_keywords"],
            "matched_flags": analysis["matched_flags"],
            "analysis_reason": analysis["analysis_reason"],
        }
    )
    return item


def analyze_items_with_budget(
    items: list[dict[str, Any]],
    cluster_by_id: dict[str, dict[str, Any]],
    max_items: int,
) -> int:
    analyzed_count = 0
    for item in items:
        ensure_analysis_fields(item)
        if analyzed_count >= max_items or item_has_analysis(item):
            continue
        cluster_config = cluster_by_id.get(item.get("cluster"))
        if not cluster_config:
            item["analysis_reason"] = "Cluster config not found."
            continue
        apply_analysis(item, cluster_config)
        analyzed_count += 1
    return analyzed_count


def alert_sort_key(alert: dict[str, Any]) -> tuple[int, int, int, str]:
    return (
        flag_rank(alert.get("flag_level", "green")),
        int(alert.get("risk_score", 0) or 0),
        int(alert.get("article_count", 0) or 0),
        alert.get("last_seen_at") or alert.get("published_at") or alert.get("created_at") or "",
    )


def event_sort_key(event: dict[str, Any]) -> tuple[int, int, int, str]:
    return (
        flag_rank(event.get("flag_level", "green")),
        int(event.get("risk_score", 0) or 0),
        int(event.get("article_count", 0) or 0),
        event.get("last_seen_at") or "",
    )


def representative_sort_key(item: dict[str, Any]) -> tuple[int, int, str]:
    return (
        int(item.get("risk_score", 0) or 0),
        source_rank(item.get("source", "")),
        item.get("published_at") or item.get("fetched_at") or "",
    )


def compact_related_item(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": item.get("id"),
        "title": item.get("title"),
        "source": item.get("source"),
        "url": item.get("url"),
        "published_at": item.get("published_at"),
        "flag_level": item.get("flag_level", "green"),
        "risk_score": item.get("risk_score", 0),
        "sentiment_label": item.get("sentiment_label", "unknown"),
        "is_duplicate": item.get("is_duplicate", False),
    }


def build_events(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    groups: list[list[dict[str, Any]]] = []
    groups_by_key: dict[str, list[dict[str, Any]]] = {}
    groups_by_cluster: dict[str, list[list[dict[str, Any]]]] = {}

    for item in items:
        ensure_analysis_fields(item)
        event_key = item.get("event_key", "")
        matched_group = groups_by_key.get(event_key)
        if matched_group is None:
            for group in groups_by_cluster.get(item.get("cluster", ""), []):
                if any(is_related_event(item, candidate) for candidate in group):
                    matched_group = group
                    break
        if matched_group is None:
            matched_group = [item]
            groups.append(matched_group)
            groups_by_cluster.setdefault(item.get("cluster", ""), []).append(matched_group)
        else:
            matched_group.append(item)
        if event_key:
            groups_by_key[event_key] = matched_group

    events = []
    for group in groups:
        analyzed_group = [item for item in group if item_has_analysis(item)]
        scoring_group = analyzed_group or group
        representative = max(scoring_group, key=representative_sort_key)
        event_id = stable_hash(representative.get("event_key") or representative.get("id", ""))
        sources = sorted(
            {item.get("source", "Unknown") for item in group if item.get("source")},
            key=str.lower,
        )
        dates = [
            item.get("published_at") or item.get("fetched_at")
            for item in group
            if item.get("published_at") or item.get("fetched_at")
        ]
        best_flag_item = max(scoring_group, key=lambda item: flag_rank(item.get("flag_level", "green")))
        risk_score = max(int(item.get("risk_score", 0) or 0) for item in scoring_group)
        if not analyzed_group:
            best_flag_item = {"flag_level": "green"}
            risk_score = 0
        representative_item_id = representative.get("id")

        for item in group:
            item["event_id"] = event_id
            item["duplicate_group_id"] = event_id
            item["is_duplicate"] = item.get("id") != representative_item_id

        events.append(
            {
                "event_id": event_id,
                "id": event_id,
                "event_key": representative.get("event_key"),
                "cluster": representative.get("cluster"),
                "event_title": representative.get("title"),
                "title": representative.get("title"),
                "representative_item_id": representative_item_id,
                "url": representative.get("url"),
                "source": representative.get("source"),
                "sources": sources,
                "article_count": len(group),
                "item_ids": [item.get("id") for item in group],
                "related_items": [compact_related_item(item) for item in sorted(group, key=representative_sort_key, reverse=True)],
                "first_seen_at": min(dates) if dates else None,
                "last_seen_at": max(dates) if dates else None,
                "published_at": representative.get("published_at"),
                "flag_level": best_flag_item.get("flag_level", "green"),
                "risk_score": risk_score,
                "sentiment_label": representative.get("sentiment_label", "unknown"),
                "sentiment_score": representative.get("sentiment_score", 0.0),
                "relevance_score": representative.get("relevance_score", 0.0),
                "matched_keywords": representative.get("matched_keywords", []),
                "matched_flags": representative.get("matched_flags", []),
                "analysis_reason": representative.get("analysis_reason", ""),
            }
        )

    events.sort(key=event_sort_key, reverse=True)
    return events


def build_stats(items: list[dict[str, Any]], events: list[dict[str, Any]], alerts: list[dict[str, Any]]) -> dict[str, int]:
    analysis_completed = sum(1 for item in items if item_has_analysis(item))
    return {
        "raw_items_total": len(items),
        "unique_events_total": len(events),
        "duplicate_items_total": sum(1 for item in items if item.get("is_duplicate")),
        "alerts_total": len(alerts),
        "analysis_completed_total": analysis_completed,
        "analysis_pending_total": max(0, len(items) - analysis_completed),
    }


def run() -> dict[str, Any]:
    setup_logging()
    logging.info("Scraper run started.")

    config = load_config()
    state = load_state()
    settings = config.get("settings", {})
    configure_sentiment(
        enabled=bool(settings.get("enable_indobert_analysis", True)),
        model_name=settings.get("sentiment_model_name") or "indolem/indobert-base-uncased",
    )
    max_items_per_run = max(1, int(settings.get("max_items_per_run", 50) or 50))
    cluster_by_id = {cluster.get("id"): cluster for cluster in config.get("clusters", [])}
    fetched_items: list[dict[str, Any]] = []

    for cluster in config.get("clusters", []):
        if not cluster.get("active", True):
            logging.info("Skipping inactive cluster: %s", cluster.get("id"))
            continue

        for query in cluster.get("queries", []):
            fetched_items.extend(fetch_rss(query, cluster))

    existing_items = [ensure_analysis_fields(item) for item in state["items"]]
    unique_new_items = deduplicate_items(existing_items, fetched_items)
    all_items = [*unique_new_items, *existing_items]
    analyzed_count = analyze_items_with_budget(all_items, cluster_by_id, max_items_per_run)
    all_items.sort(key=lambda item: item.get("published_at") or item.get("fetched_at") or "", reverse=True)
    all_items = all_items[:1000]
    all_events = build_events(all_items)
    all_alerts = [
        build_alert_from_event(event)
        for event in all_events
        if event.get("flag_level") != "green" and event.get("risk_score", 0) > 0
    ]
    all_alerts.sort(key=alert_sort_key, reverse=True)
    stats = build_stats(all_items, all_events, all_alerts)

    next_state = {
        "last_run": utc_now_iso(),
        "items": all_items,
        "events": all_events[:1000],
        "alerts": all_alerts[:500],
        "stats": stats,
    }
    save_state(next_state)

    logging.info(
        "Scraper run completed. raw_items=%s fetched=%s new=%s analyzed=%s events=%s duplicates=%s alerts=%s red=%s orange=%s yellow=%s",
        len(all_items),
        len(fetched_items),
        len(unique_new_items),
        analyzed_count,
        stats["unique_events_total"],
        stats["duplicate_items_total"],
        len(all_alerts),
        sum(1 for alert in all_alerts if alert.get("flag_level") == "red"),
        sum(1 for alert in all_alerts if alert.get("flag_level") == "orange"),
        sum(1 for alert in all_alerts if alert.get("flag_level") == "yellow"),
    )
    return next_state


if __name__ == "__main__":
    result = run()
    print(
        json.dumps(
            {
                "last_run": result["last_run"],
                "items": len(result["items"]),
                "events": len(result.get("events", [])),
                "alerts": len(result["alerts"]),
                "duplicates": result.get("stats", {}).get("duplicate_items_total", 0),
            },
            ensure_ascii=False,
        )
    )
