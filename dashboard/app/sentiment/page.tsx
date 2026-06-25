import { SentimentAnalysisDashboard } from "@/components/SentimentAnalysisDashboard";
import { getMonitorConfig, getMonitorState } from "@/lib/monitor";

export const dynamic = "force-dynamic";

export default async function SentimentPage() {
  const [state, config] = await Promise.all([getMonitorState(), getMonitorConfig()]);
  return <SentimentAnalysisDashboard state={state} config={config} />;
}
