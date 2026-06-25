import { ExternalLink } from "lucide-react";
import { flagClasses, flagFromRisk, sentimentClasses } from "@/lib/flagRules";
import type { MonitorAlert, MonitorConfig } from "@/lib/types";
import { SourceBadge } from "./SourceBadge";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function RiskBar({ score }: { score: number }) {
  const safeScore = Math.max(0, Math.min(score || 0, 100));
  const flag = flagFromRisk(safeScore);

  return (
    <div className="mt-3 max-w-xs">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">Risk score</span>
        <span className="font-semibold text-slate-950">{safeScore}/100</span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100">
        <div
          className={`h-2 rounded-full ${
            flag === "red"
              ? "bg-red-500"
              : flag === "orange"
                ? "bg-orange-500"
                : flag === "yellow"
                  ? "bg-amber-400"
                  : "bg-emerald-500"
          }`}
          style={{ width: `${safeScore}%` }}
        />
      </div>
    </div>
  );
}

export function AlertCard({
  alert,
  config,
}: {
  alert: MonitorAlert;
  config: MonitorConfig;
}) {
  const cluster = config.clusters.find((item) => item.id === alert.cluster);

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${flagClasses[alert.flag_level]}`}>
              {alert.flag_level}
            </span>
            <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${sentimentClasses[alert.sentiment_label ?? "unknown"]}`}>
              {alert.sentiment_label ?? "unknown"}
            </span>
            <SourceBadge source={alert.source ?? alert.sources?.[0] ?? "Unknown"} />
            {alert.article_count ? (
              <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
                {alert.article_count} artikel
              </span>
            ) : null}
            <span className="text-xs font-medium text-slate-500">
              {cluster?.name ?? alert.cluster}
            </span>
          </div>
          <h2 className="text-base font-semibold leading-6 text-slate-950">{alert.title}</h2>
          {alert.sources?.length ? (
            <p className="mt-2 text-xs text-slate-500">
              Sources: {alert.sources.slice(0, 6).join(", ")}
              {alert.sources.length > 6 ? ` +${alert.sources.length - 6}` : ""}
            </p>
          ) : null}
          <p className="mt-2 text-sm text-slate-600">{alert.reason}</p>
          <RiskBar score={alert.risk_score ?? 0} />
          <p className="mt-3 text-xs text-slate-500">{formatDate(alert.created_at)}</p>
        </div>
        <a
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-950"
          href={alert.url}
          target="_blank"
          rel="noreferrer"
          title="Buka berita asli"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </article>
  );
}
