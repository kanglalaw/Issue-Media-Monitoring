"use client";

import { Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { flagClasses, sentimentClasses } from "@/lib/flagRules";
import type { MonitorConfig, MonitorEvent, MonitorState, SentimentLabel } from "@/lib/types";

const sentiments: SentimentLabel[] = ["negative", "neutral", "positive", "unknown"];

function percent(value: number, total: number) {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
}

function BarRow({
  label,
  value,
  total,
  className,
}: {
  label: string;
  value: number;
  total: number;
  className: string;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-semibold text-slate-950">
          {value} <span className="text-xs text-slate-500">({percent(value, total)}%)</span>
        </span>
      </div>
      <div className="h-3 rounded-full bg-slate-100">
        <div className={`h-3 rounded-full ${className}`} style={{ width: `${percent(value, total)}%` }} />
      </div>
    </div>
  );
}

function renderInlineMarkdown(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return <span key={index}>{part}</span>;
  });
}

function SummaryMarkdown({ content }: { content: string }) {
  const lines = content.split("\n");

  return (
    <div className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-1" />;

        const numberedHeading = trimmed.match(/^(\d+)[.)]\s+\*\*(.+)\*\*$/);
        if (numberedHeading) {
          return (
            <h3 key={index} className="pt-2 text-sm font-semibold text-slate-950">
              {numberedHeading[1]}. {numberedHeading[2]}
            </h3>
          );
        }

        const bullet = trimmed.match(/^[-*]\s+(.*)$/);
        if (bullet) {
          return (
            <div key={index} className="flex gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
              <p>{renderInlineMarkdown(bullet[1])}</p>
            </div>
          );
        }

        return <p key={index}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

export function SentimentAnalysisDashboard({
  state,
  config,
}: {
  state: MonitorState;
  config: MonitorConfig;
}) {
  const [summary, setSummary] = useState<string | null>(null);
  const [summaryStatus, setSummaryStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const analyzedEvents = useMemo(
    () => state.events.filter((event) => event.analysis_reason && event.analysis_reason !== "Pending analysis."),
    [state.events],
  );
  const total = analyzedEvents.length;
  const sentimentCounts = Object.fromEntries(
    sentiments.map((sentiment) => [
      sentiment,
      analyzedEvents.filter((event) => event.sentiment_label === sentiment).length,
    ]),
  ) as Record<SentimentLabel, number>;
  const flagCounts = {
    red: analyzedEvents.filter((event) => event.flag_level === "red").length,
    orange: analyzedEvents.filter((event) => event.flag_level === "orange").length,
    yellow: analyzedEvents.filter((event) => event.flag_level === "yellow").length,
    green: analyzedEvents.filter((event) => event.flag_level === "green").length,
  };
  const clusterRows = config.clusters.map((cluster) => {
    const clusterEvents = analyzedEvents.filter((event) => event.cluster === cluster.id);
    return {
      id: cluster.id,
      name: cluster.name,
      total: clusterEvents.length,
      negative: clusterEvents.filter((event) => event.sentiment_label === "negative").length,
      neutral: clusterEvents.filter((event) => event.sentiment_label === "neutral").length,
      positive: clusterEvents.filter((event) => event.sentiment_label === "positive").length,
      unknown: clusterEvents.filter((event) => event.sentiment_label === "unknown").length,
      avgRisk:
        clusterEvents.length === 0
          ? 0
          : Math.round(clusterEvents.reduce((sum, event) => sum + (event.risk_score ?? 0), 0) / clusterEvents.length),
    };
  });
  const topEvents = [...analyzedEvents]
    .sort((a, b) => (b.risk_score ?? 0) - (a.risk_score ?? 0))
    .slice(0, 8);

  async function generateSummary() {
    setSummaryStatus("loading");
    setError(null);
    setSummary(null);

    const response = await fetch("/api/analysis-summary", { method: "POST" });
    const result = await response.json();
    if (!response.ok) {
      setSummaryStatus("error");
      setError(result.error ?? "Gagal membuat summary.");
      return;
    }

    setSummaryStatus("idle");
    setSummary(result.summary);
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Sentiment Analysis</h1>
          <p className="text-sm text-slate-500">
            {total} event dianalisis dari {state.events.length} unique events.
          </p>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          type="button"
          disabled={summaryStatus === "loading"}
          onClick={generateSummary}
        >
          <Sparkles className="h-4 w-4" />
          {summaryStatus === "loading" ? "Membuat summary..." : "Generate AI Summary"}
        </button>
      </section>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      ) : null}
      {summary ? (
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-semibold text-slate-950">Summary Analisis</h2>
          <SummaryMarkdown content={summary} />
        </section>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-semibold text-slate-950">Distribusi Sentimen</h2>
          <div className="mt-4 space-y-4">
            <BarRow label="Negative" value={sentimentCounts.negative} total={total} className="bg-red-500" />
            <BarRow label="Neutral" value={sentimentCounts.neutral} total={total} className="bg-slate-400" />
            <BarRow label="Positive" value={sentimentCounts.positive} total={total} className="bg-emerald-500" />
            <BarRow label="Unknown" value={sentimentCounts.unknown} total={total} className="bg-zinc-400" />
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-semibold text-slate-950">Distribusi Flag</h2>
          <div className="mt-4 space-y-4">
            <BarRow label="Red" value={flagCounts.red} total={total} className="bg-red-500" />
            <BarRow label="Orange" value={flagCounts.orange} total={total} className="bg-orange-500" />
            <BarRow label="Yellow" value={flagCounts.yellow} total={total} className="bg-amber-400" />
            <BarRow label="Green" value={flagCounts.green} total={total} className="bg-emerald-500" />
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <h2 className="text-base font-semibold text-slate-950">Sentimen per Cluster</h2>
        </div>
        <div className="grid gap-0 divide-y divide-slate-100">
          {clusterRows.map((row) => (
            <div key={row.id} className="grid gap-3 p-4 lg:grid-cols-[1.2fr_1fr_auto] lg:items-center">
              <div>
                <p className="font-semibold text-slate-950">{row.name}</p>
                <p className="text-sm text-slate-500">{row.total} event, avg risk {row.avgRisk}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {sentiments.map((sentiment) => (
                  <span key={sentiment} className={`rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${sentimentClasses[sentiment]}`}>
                    {sentiment}: {row[sentiment]}
                  </span>
                ))}
              </div>
              <div className="h-2 rounded-full bg-slate-100 lg:w-40">
                <div className="h-2 rounded-full bg-slate-900" style={{ width: `${Math.min(row.avgRisk, 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <h2 className="text-base font-semibold text-slate-950">Top Risk Events</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {topEvents.map((event) => (
            <div key={event.event_id} className="grid gap-3 p-4 lg:grid-cols-[1fr_auto_auto] lg:items-center">
              <div>
                <p className="font-medium text-slate-950">{event.event_title}</p>
                <p className="mt-1 text-xs text-slate-500">{event.analysis_reason}</p>
              </div>
              <span className={`w-fit rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${sentimentClasses[event.sentiment_label]}`}>
                {event.sentiment_label}
              </span>
              <span className={`w-fit rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${flagClasses[event.flag_level]}`}>
                {event.flag_level} · {event.risk_score}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
