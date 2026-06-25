import { NextResponse } from "next/server";
import { getMonitorConfig, saveMonitorConfig } from "@/lib/monitor";
import type { MonitorConfig } from "@/lib/types";

export async function GET() {
  const config = await getMonitorConfig();
  return NextResponse.json(config);
}

export async function POST(request: Request) {
  const config = (await request.json()) as MonitorConfig;

  if (!Array.isArray(config.clusters)) {
    return NextResponse.json({ error: "Invalid config payload" }, { status: 400 });
  }

  await saveMonitorConfig(config);
  return NextResponse.json({ status: "saved" });
}
