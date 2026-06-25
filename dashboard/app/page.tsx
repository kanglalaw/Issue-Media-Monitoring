import { IssueTable } from "@/components/IssueTable";
import { SummaryCards } from "@/components/SummaryCards";
import { getMonitorConfig, getMonitorState } from "@/lib/monitor";

export const dynamic = "force-dynamic";

function formatLastRun(value: string | null) {
  if (!value) return "Belum pernah berjalan";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "medium",
  }).format(new Date(value));
}

export default async function DashboardPage() {
  const [state, config] = await Promise.all([getMonitorState(), getMonitorConfig()]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-amber-700">
          Intelligence dashboard
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
          Media Monitoring Indonesia
        </h1>
        <p className="text-sm text-slate-500">Last run scraper: {formatLastRun(state.last_run)}</p>
      </section>

      <SummaryCards state={state} />
      <IssueTable events={state.events} config={config} />
    </div>
  );
}
