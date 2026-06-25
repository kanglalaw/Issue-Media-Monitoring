import { ExternalLink } from "lucide-react";
import { flagClasses } from "@/lib/flagRules";
import { getMonitorConfig, getMonitorState } from "@/lib/monitor";

export const dynamic = "force-dynamic";

function formatDate(value: string | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default async function RawItemsPage() {
  const [state, config] = await Promise.all([getMonitorState(), getMonitorConfig()]);
  const clusterNameById = new Map(config.clusters.map((cluster) => [cluster.id, cluster.name]));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Raw Items</h1>
        <p className="text-sm text-slate-500">Semua artikel mentah untuk debugging duplicate grouping.</p>
      </div>

      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Waktu</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Cluster</th>
              <th className="px-4 py-3">Judul</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Risk</th>
              <th className="px-4 py-3">Flag</th>
              <th className="px-4 py-3">Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.items.map((item) => (
              <tr key={item.id} className="align-top hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(item.published_at)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${item.is_duplicate ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"}`}>
                    {item.is_duplicate ? "duplicate" : "representative"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                  {clusterNameById.get(item.cluster) ?? item.cluster}
                </td>
                <td className="max-w-xl px-4 py-3 font-medium text-slate-950">
                  {item.title}
                  <p className="mt-1 text-xs text-slate-500">{item.event_key}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">{item.source}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{item.risk_score ?? 0}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${flagClasses[item.flag_level]}`}>
                    {item.flag_level}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <a
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-950"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    title="Buka artikel"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
