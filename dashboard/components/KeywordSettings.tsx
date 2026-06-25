"use client";

import { Play, Save } from "lucide-react";
import { useState } from "react";
import type { MonitorCluster, MonitorConfig, MonitorSettings } from "@/lib/types";

function listToText(items: string[]) {
  return items.join("\n");
}

function textToList(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function ClusterEditor({
  cluster,
  onChange,
}: {
  cluster: MonitorCluster;
  onChange: (cluster: MonitorCluster) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-950">{cluster.name}</h2>
          <p className="text-sm text-slate-500">{cluster.id}</p>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            checked={cluster.active}
            className="h-4 w-4 rounded border-slate-300 text-slate-900"
            type="checkbox"
            onChange={(event) => onChange({ ...cluster, active: event.target.checked })}
          />
          Active
        </label>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Interval menit
          <input
            className="h-10 rounded-md border border-slate-300 px-3 text-sm shadow-sm"
            min={1}
            type="number"
            value={cluster.interval_minutes}
            onChange={(event) =>
              onChange({ ...cluster, interval_minutes: Number(event.target.value) || 1 })
            }
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700 lg:row-span-2">
          Queries
          <textarea
            className="min-h-40 rounded-md border border-slate-300 p-3 font-mono text-sm shadow-sm"
            value={listToText(cluster.queries)}
            onChange={(event) => onChange({ ...cluster, queries: textToList(event.target.value) })}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Trigger words
          <textarea
            className="min-h-24 rounded-md border border-slate-300 p-3 font-mono text-sm shadow-sm"
            value={listToText(cluster.trigger_words)}
            onChange={(event) =>
              onChange({ ...cluster, trigger_words: textToList(event.target.value) })
            }
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Red flags
          <textarea
            className="min-h-32 rounded-md border border-slate-300 p-3 font-mono text-sm shadow-sm"
            value={listToText(cluster.red_flags)}
            onChange={(event) => onChange({ ...cluster, red_flags: textToList(event.target.value) })}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Orange flags
          <textarea
            className="min-h-32 rounded-md border border-slate-300 p-3 font-mono text-sm shadow-sm"
            value={listToText(cluster.orange_flags)}
            onChange={(event) =>
              onChange({ ...cluster, orange_flags: textToList(event.target.value) })
            }
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Yellow flags
          <textarea
            className="min-h-32 rounded-md border border-slate-300 p-3 font-mono text-sm shadow-sm"
            value={listToText(cluster.yellow_flags)}
            onChange={(event) =>
              onChange({ ...cluster, yellow_flags: textToList(event.target.value) })
            }
          />
        </label>
      </div>
    </section>
  );
}

function AnalysisSettingsEditor({
  settings,
  onChange,
}: {
  settings: MonitorSettings;
  onChange: (settings: MonitorSettings) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-base font-semibold text-slate-950">Analisis NLP</h2>
        <p className="text-sm text-slate-500">Konfigurasi IndoBERT dan batas analisis per run.</p>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            checked={settings.enable_indobert_analysis}
            className="h-4 w-4 rounded border-slate-300 text-slate-900"
            type="checkbox"
            onChange={(event) =>
              onChange({ ...settings, enable_indobert_analysis: event.target.checked })
            }
          />
          Enable IndoBERT
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Sentiment model
          <input
            className="h-10 rounded-md border border-slate-300 px-3 text-sm shadow-sm"
            value={settings.sentiment_model_name}
            onChange={(event) => onChange({ ...settings, sentiment_model_name: event.target.value })}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Max items per run
          <input
            className="h-10 rounded-md border border-slate-300 px-3 text-sm shadow-sm"
            min={1}
            type="number"
            value={settings.max_items_per_run}
            onChange={(event) =>
              onChange({ ...settings, max_items_per_run: Number(event.target.value) || 1 })
            }
          />
        </label>
      </div>
    </section>
  );
}

export function KeywordSettings({ initialConfig }: { initialConfig: MonitorConfig }) {
  const [config, setConfig] = useState(initialConfig);
  const [status, setStatus] = useState<string | null>(null);

  function updateCluster(nextCluster: MonitorCluster) {
    setConfig((current) => ({
      ...current,
      clusters: current.clusters.map((cluster) =>
        cluster.id === nextCluster.id ? nextCluster : cluster,
      ),
    }));
  }

  function updateSettings(settings: MonitorSettings) {
    setConfig((current) => ({
      ...current,
      settings,
    }));
  }

  async function saveConfig() {
    setStatus("Menyimpan config...");
    const response = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    setStatus(response.ok ? "Config tersimpan." : "Gagal menyimpan config.");
  }

  async function runScraper() {
    setStatus("Menjalankan scraper...");
    const response = await fetch("/api/run-scraper", { method: "POST" });
    const result = await response.json();
    setStatus(
      response.ok
        ? `Scraper selesai. ${result.stdout ?? ""}`.trim()
        : `Scraper gagal. ${result.error ?? result.stderr ?? ""}`.trim(),
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Settings</h1>
          <p className="text-sm text-slate-500">Kelola cluster, keyword, dan flag rule.</p>
        </div>
        <div className="flex gap-2">
          <button
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
            type="button"
            onClick={saveConfig}
          >
            <Save className="h-4 w-4" />
            Simpan
          </button>
          <button
            className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 shadow-sm hover:bg-amber-400"
            type="button"
            onClick={runScraper}
          >
            <Play className="h-4 w-4" />
            Jalankan Scraper
          </button>
        </div>
      </div>

      {status ? (
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700 shadow-sm">
          {status}
        </div>
      ) : null}

      <AnalysisSettingsEditor settings={config.settings} onChange={updateSettings} />

      {config.clusters.map((cluster) => (
        <ClusterEditor key={cluster.id} cluster={cluster} onChange={updateCluster} />
      ))}
    </div>
  );
}
