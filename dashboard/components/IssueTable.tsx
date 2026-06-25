"use client";

import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import { Fragment } from "react";
import { useMemo, useState } from "react";
import { flagClasses, flagFromRisk, sentimentClasses } from "@/lib/flagRules";
import type { MonitorConfig, MonitorEvent, SentimentLabel } from "@/lib/types";
import { SourceBadge } from "./SourceBadge";

function formatDate(value: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function RiskBar({ score }: { score: number }) {
  const safeScore = Math.max(0, Math.min(score || 0, 100));
  const flag = flagFromRisk(safeScore);

  return (
    <div className="w-full min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-900">{safeScore}</span>
        <span className="text-xs text-slate-500">/100</span>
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

function SentimentBadge({ label }: { label: SentimentLabel }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${sentimentClasses[label]}`}>
      {label}
    </span>
  );
}

export function IssueTable({
  events,
  config,
}: {
  events: MonitorEvent[];
  config: MonitorConfig;
}) {
  const [cluster, setCluster] = useState("all");
  const [flag, setFlag] = useState("all");
  const [risk, setRisk] = useState("all");
  const [sentiment, setSentiment] = useState("all");
  const [expandedEventIds, setExpandedEventIds] = useState<Set<string>>(new Set());
  const clusterNameById = new Map(config.clusters.map((item) => [item.id, item.name]));
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const clusterMatch = cluster === "all" || event.cluster === cluster;
      const flagMatch = flag === "all" || event.flag_level === flag;
      const sentimentMatch = sentiment === "all" || event.sentiment_label === sentiment;
      const riskScore = event.risk_score ?? 0;
      const riskMatch =
        risk === "all" ||
        (risk === "red" && riskScore >= 85) ||
        (risk === "orange" && riskScore >= 70 && riskScore < 85) ||
        (risk === "yellow" && riskScore >= 45 && riskScore < 70) ||
        (risk === "green" && riskScore < 45);

      return clusterMatch && flagMatch && riskMatch && sentimentMatch;
    });
  }, [cluster, events, flag, risk, sentiment]);

  function toggleExpanded(eventId: string) {
    setExpandedEventIds((current) => {
      const next = new Set(current);
      if (next.has(eventId)) next.delete(eventId);
      else next.add(eventId);
      return next;
    });
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-950">Unique events</h2>
          <p className="text-sm text-slate-500">{filteredEvents.length} event ditampilkan</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <select
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none"
            value={cluster}
            onChange={(event) => setCluster(event.target.value)}
          >
            <option value="all">Semua cluster</option>
            {config.clusters.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none"
            value={risk}
            onChange={(event) => setRisk(event.target.value)}
          >
            <option value="all">Semua risk</option>
            <option value="red">Risk red 85-100</option>
            <option value="orange">Risk orange 70-84</option>
            <option value="yellow">Risk yellow 45-69</option>
            <option value="green">Risk green 0-44</option>
          </select>
          <select
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none"
            value={flag}
            onChange={(event) => setFlag(event.target.value)}
          >
            <option value="all">Semua flag</option>
            <option value="red">Flag red</option>
            <option value="orange">Flag orange</option>
            <option value="yellow">Flag yellow</option>
            <option value="green">Flag green</option>
          </select>
          <select
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none"
            value={sentiment}
            onChange={(event) => setSentiment(event.target.value)}
          >
            <option value="all">Semua sentiment</option>
            <option value="negative">Negative</option>
            <option value="neutral">Neutral</option>
            <option value="positive">Positive</option>
            <option value="unknown">Unknown</option>
          </select>
        </div>
      </div>

      <div>
        <table className="w-full table-fixed divide-y divide-slate-200 text-sm">
          <colgroup>
            <col className="w-[9%]" />
            <col className="w-[9%]" />
            <col className="w-[36%]" />
            <col className="w-[15%]" />
            <col className="w-[7%]" />
            <col className="w-[8%]" />
            <col className="w-[9%]" />
            <col className="w-[4%]" />
            <col className="w-[3%]" />
          </colgroup>
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Waktu</th>
              <th className="px-4 py-3">Cluster</th>
              <th className="px-4 py-3">Event Title</th>
              <th className="px-4 py-3">Sources</th>
              <th className="px-4 py-3">Articles</th>
              <th className="px-4 py-3">Sentiment</th>
              <th className="px-4 py-3">Risk</th>
              <th className="px-4 py-3">Flag</th>
              <th className="px-4 py-3">Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredEvents.map((event) => {
              const isExpanded = expandedEventIds.has(event.event_id);
              return (
                <Fragment key={event.event_id}>
                  <tr key={event.event_id} className="align-top hover:bg-slate-50">
                    <td className="px-3 py-3 text-slate-600">
                      {formatDate(event.last_seen_at)}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {clusterNameById.get(event.cluster) ?? event.cluster}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-950">
                      <button
                        className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        type="button"
                        title="Lihat artikel terkait"
                        onClick={() => toggleExpanded(event.event_id)}
                      >
                        {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                      {event.event_title}
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {event.analysis_reason || "Belum dianalisis."}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {event.sources.slice(0, 2).map((source) => (
                          <SourceBadge key={source} source={source} />
                        ))}
                        {event.sources.length > 2 ? (
                          <span className="text-xs font-medium text-slate-500">
                            +{event.sources.length - 2}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{event.article_count}</td>
                    <td className="px-3 py-3">
                      <SentimentBadge label={event.sentiment_label ?? "unknown"} />
                    </td>
                    <td className="px-3 py-3">
                      <RiskBar score={event.risk_score ?? 0} />
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${flagClasses[event.flag_level]}`}>
                        {event.flag_level}
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <a
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-950"
                        href={event.url}
                        target="_blank"
                        rel="noreferrer"
                        title="Buka artikel representatif"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </td>
                  </tr>
                  {isExpanded ? (
                    <tr key={`${event.event_id}-related`} className="bg-slate-50">
                      <td colSpan={9} className="px-4 py-3">
                        <div className="space-y-2">
                          {event.related_items.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-col gap-2 rounded-md border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <SourceBadge source={item.source} />
                                  <span className={`rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${item.is_duplicate ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"}`}>
                                    {item.is_duplicate ? "duplicate" : "representative"}
                                  </span>
                                  <span className="text-xs text-slate-500">{formatDate(item.published_at)}</span>
                                </div>
                                <p className="mt-2 text-sm font-medium text-slate-900">{item.title}</p>
                              </div>
                              <a
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-950"
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                title="Buka artikel terkait"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
            {filteredEvents.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={9}>
                  Belum ada event untuk filter ini.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
