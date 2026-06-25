import { AlertCard } from "@/components/AlertCard";
import { flagRank } from "@/lib/flagRules";
import { getMonitorConfig, getMonitorState } from "@/lib/monitor";

export const dynamic = "force-dynamic";

export default async function AlertsPage() {
  const [state, config] = await Promise.all([getMonitorState(), getMonitorConfig()]);
  const alerts = state.alerts.sort((a, b) => {
    const flagDiff = flagRank[b.flag_level] - flagRank[a.flag_level];
    if (flagDiff !== 0) return flagDiff;
    const riskDiff = (b.risk_score ?? 0) - (a.risk_score ?? 0);
    if (riskDiff !== 0) return riskDiff;
    const countDiff = (b.article_count ?? 0) - (a.article_count ?? 0);
    if (countDiff !== 0) return countDiff;
    return (
      new Date(b.last_seen_at ?? b.published_at ?? b.created_at).getTime() -
      new Date(a.last_seen_at ?? a.published_at ?? a.created_at).getTime()
    );
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Alerts</h1>
        <p className="text-sm text-slate-500">Red, orange, dan yellow alerts dari collector.</p>
      </div>

      <div className="grid gap-3">
        {alerts.map((alert) => (
          <AlertCard key={alert.id} alert={alert} config={config} />
        ))}
        {alerts.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            Belum ada alert.
          </div>
        ) : null}
      </div>
    </div>
  );
}
