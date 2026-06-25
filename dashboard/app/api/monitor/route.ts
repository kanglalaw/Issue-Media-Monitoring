import { NextResponse } from "next/server";
import { getMonitorState } from "@/lib/monitor";

export async function GET() {
  const state = await getMonitorState();
  return NextResponse.json(state);
}
