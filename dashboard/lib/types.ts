export type FlagLevel = "green" | "yellow" | "orange" | "red";
export type SentimentLabel = "negative" | "neutral" | "positive" | "unknown";

export type MonitorItem = {
  id: string;
  cluster: string;
  title: string;
  source: string;
  url: string;
  published_at: string | null;
  fetched_at: string;
  summary: string;
  flag_level: FlagLevel;
  risk_score: number;
  sentiment_label: SentimentLabel;
  sentiment_score: number;
  sentiment_model: string;
  relevance_score: number;
  matched_keywords: string[];
  matched_flags: string[];
  analysis_reason: string;
  event_id?: string;
  is_duplicate?: boolean;
  duplicate_group_id?: string;
  normalized_title?: string;
  event_key?: string;
  significant_terms?: string[];
};

export type RelatedArticle = {
  id: string;
  title: string;
  source: string;
  url: string;
  published_at: string | null;
  flag_level: FlagLevel;
  risk_score: number;
  sentiment_label: SentimentLabel;
  is_duplicate: boolean;
};

export type MonitorEvent = {
  id: string;
  event_id: string;
  event_key: string;
  cluster: string;
  event_title: string;
  title: string;
  representative_item_id: string;
  url: string;
  source: string;
  sources: string[];
  article_count: number;
  item_ids: string[];
  related_items: RelatedArticle[];
  first_seen_at: string | null;
  last_seen_at: string | null;
  published_at: string | null;
  flag_level: FlagLevel;
  risk_score: number;
  sentiment_label: SentimentLabel;
  sentiment_score: number;
  relevance_score: number;
  matched_keywords: string[];
  matched_flags: string[];
  analysis_reason: string;
};

export type MonitorAlert = {
  id: string;
  cluster: string;
  title: string;
  source?: string;
  sources?: string[];
  article_count?: number;
  event_id?: string;
  url: string;
  flag_level: Exclude<FlagLevel, "green">;
  risk_score: number;
  sentiment_label: SentimentLabel;
  reason: string;
  created_at: string;
  published_at?: string | null;
  last_seen_at?: string | null;
};

export type MonitorStats = {
  raw_items_total: number;
  unique_events_total: number;
  duplicate_items_total: number;
  alerts_total: number;
  analysis_completed_total: number;
  analysis_pending_total: number;
};

export type MonitorState = {
  last_run: string | null;
  items: MonitorItem[];
  events: MonitorEvent[];
  alerts: MonitorAlert[];
  stats: MonitorStats;
};

export type MonitorCluster = {
  id: string;
  name: string;
  active: boolean;
  interval_minutes: number;
  queries: string[];
  trigger_words: string[];
  red_flags: string[];
  orange_flags: string[];
  yellow_flags: string[];
};

export type MonitorSettings = {
  enable_indobert_analysis: boolean;
  sentiment_model_name: string;
  max_items_per_run: number;
};

export type MonitorConfig = {
  settings: MonitorSettings;
  clusters: MonitorCluster[];
};
