import { NextResponse } from "next/server";
import { getMonitorState } from "@/lib/monitor";

export async function POST() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY belum diset di environment dashboard." },
      { status: 400 },
    );
  }

  const state = await getMonitorState();
  const analyzedEvents = state.events
    .filter((event) => event.analysis_reason && event.analysis_reason !== "Pending analysis.")
    .sort((a, b) => (b.risk_score ?? 0) - (a.risk_score ?? 0));
  const topEvents = analyzedEvents.slice(0, 20).map((event) => ({
    title: event.event_title,
    cluster: event.cluster,
    flag_level: event.flag_level,
    risk_score: event.risk_score,
    sentiment_label: event.sentiment_label,
    article_count: event.article_count,
    sources: event.sources.slice(0, 5),
    reason: event.analysis_reason,
  }));
  const sentimentCounts = ["negative", "neutral", "positive", "unknown"].map((sentiment) => ({
    sentiment,
    count: analyzedEvents.filter((event) => event.sentiment_label === sentiment).length,
  }));
  const flagCounts = ["red", "orange", "yellow", "green"].map((flag) => ({
    flag,
    count: analyzedEvents.filter((event) => event.flag_level === flag).length,
  }));

  const input = `
Anda adalah analis media monitoring Indonesia. Buat summary singkat, tajam, dan operasional dalam Bahasa Indonesia.

Data agregat:
${JSON.stringify(
  {
    stats: state.stats,
    sentiment_counts: sentimentCounts,
    flag_counts: flagCounts,
  },
  null,
  2,
)}

Top events:
${JSON.stringify(topEvents, null, 2)}

Format jawaban:
1. Ringkasan situasi 3-5 kalimat.
2. Isu prioritas dalam bullet.
3. Sentimen dominan dan interpretasinya.
4. Rekomendasi tindak lanjut monitoring.
`.trim();

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_SUMMARY_MODEL ?? "gpt-5.2",
        input,
        max_output_tokens: 900,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { error: result.error?.message ?? "OpenAI summary request failed." },
        { status: response.status },
      );
    }

    const summary =
      result.output_text ??
      result.output
        ?.flatMap((item: { content?: Array<{ text?: string }> }) => item.content ?? [])
        .map((content: { text?: string }) => content.text ?? "")
        .join("\n")
        .trim();

    return NextResponse.json({ summary: summary || "Summary kosong dari OpenAI." });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menghubungi OpenAI API." },
      { status: 500 },
    );
  }
}
