import { promises as fs } from "fs";
import path from "path";
import type { MonitorConfig, MonitorEvent, MonitorItem, MonitorState } from "./types";

const projectRoot = path.resolve(process.cwd(), "..");
const collectorDir = path.join(projectRoot, "collector");
const statePath = path.join(collectorDir, "monitor_state.json");
const configPath = path.join(collectorDir, "config.json");

export const paths = {
  collectorDir,
  statePath,
  configPath,
};

const emptyState: MonitorState = {
  last_run: null,
  items: [],
  events: [],
  alerts: [],
  stats: {
    raw_items_total: 0,
    unique_events_total: 0,
    duplicate_items_total: 0,
    alerts_total: 0,
    analysis_completed_total: 0,
    analysis_pending_total: 0,
  },
};

const emptyConfig: MonitorConfig = {
  settings: {
    enable_indobert_analysis: true,
    sentiment_model_name: "indolem/indobert-base-uncased",
    max_items_per_run: 50,
  },
  clusters: [],
};

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`Unable to read JSON file at ${filePath}`, error);
    return fallback;
  }
}

export async function getMonitorState(): Promise<MonitorState> {
  const state = await readJsonFile<MonitorState>(statePath, emptyState);
  const items = state.items ?? [];
  const events = state.events?.length ? state.events : items.map(itemToEvent);
  const stats = {
    ...(state.stats ?? {}),
    raw_items_total: items.length,
    unique_events_total: events.length,
    duplicate_items_total: items.filter((item) => item.is_duplicate).length,
    alerts_total: state.alerts?.length ?? 0,
    analysis_completed_total: items.filter(
      (item) => item.analysis_reason && item.analysis_reason !== "Pending analysis.",
    ).length,
    analysis_pending_total: items.filter(
      (item) => !item.analysis_reason || item.analysis_reason === "Pending analysis.",
    ).length,
  };

  return {
    last_run: state.last_run ?? null,
    items,
    events,
    alerts: state.alerts ?? [],
    stats,
  };
}

function itemToEvent(item: MonitorItem): MonitorEvent {
  return {
    id: item.event_id || item.id,
    event_id: item.event_id || item.id,
    event_key: item.event_key || item.id,
    cluster: item.cluster,
    event_title: item.title,
    title: item.title,
    representative_item_id: item.id,
    url: item.url,
    source: item.source,
    sources: [item.source].filter(Boolean),
    article_count: 1,
    item_ids: [item.id],
    related_items: [
      {
        id: item.id,
        title: item.title,
        source: item.source,
        url: item.url,
        published_at: item.published_at,
        flag_level: item.flag_level,
        risk_score: item.risk_score ?? 0,
        sentiment_label: item.sentiment_label ?? "unknown",
        is_duplicate: Boolean(item.is_duplicate),
      },
    ],
    first_seen_at: item.published_at ?? item.fetched_at ?? null,
    last_seen_at: item.published_at ?? item.fetched_at ?? null,
    published_at: item.published_at,
    flag_level: item.flag_level,
    risk_score: item.risk_score ?? 0,
    sentiment_label: item.sentiment_label ?? "unknown",
    sentiment_score: item.sentiment_score ?? 0,
    relevance_score: item.relevance_score ?? 0,
    matched_keywords: item.matched_keywords ?? [],
    matched_flags: item.matched_flags ?? [],
    analysis_reason: item.analysis_reason ?? "",
  };
}

export async function getMonitorConfig(): Promise<MonitorConfig> {
  const config = await readJsonFile<MonitorConfig>(configPath, emptyConfig);
  return {
    settings: {
      ...emptyConfig.settings,
      ...(config.settings ?? {}),
    },
    clusters: config.clusters ?? [],
  };
}

export async function saveMonitorConfig(config: MonitorConfig): Promise<void> {
  await fs.mkdir(collectorDir, { recursive: true });
  await fs.writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
}
