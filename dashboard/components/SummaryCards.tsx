import type { MonitorState } from "@/lib/types";

function formatLastRun(value: string | null) {
  if (!value) return "Belum pernah";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function SummaryCards({ state }: { state: MonitorState }) {
  const cards = [
    { label: "Raw items", value: state.stats.raw_items_total, tone: "border-slate-200" },
    { label: "Unique events", value: state.stats.unique_events_total, tone: "border-slate-300" },
    { label: "Duplicate items", value: state.stats.duplicate_items_total, tone: "border-amber-300" },
    { label: "Alerts", value: state.stats.alerts_total, tone: "border-red-300" },
    { label: "Analysis done", value: state.stats.analysis_completed_total, tone: "border-emerald-300" },
    { label: "Pending", value: state.stats.analysis_pending_total, tone: "border-slate-300" },
    { label: "Last run", value: formatLastRun(state.last_run), tone: "border-slate-300" },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      {cards.map((card) => (
        <div key={card.label} className={`rounded-lg border ${card.tone} bg-white p-4 shadow-sm`}>
          <p className="text-sm font-medium text-slate-500">{card.label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
            {card.value}
          </p>
        </div>
      ))}
    </section>
  );
}
