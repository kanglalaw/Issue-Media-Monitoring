import { KeywordSettings } from "@/components/KeywordSettings";
import { getMonitorConfig } from "@/lib/monitor";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const config = await getMonitorConfig();
  return <KeywordSettings initialConfig={config} />;
}
