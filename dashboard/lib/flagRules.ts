import type { FlagLevel, SentimentLabel } from "./types";

export const flagRank: Record<FlagLevel, number> = {
  red: 3,
  orange: 2,
  yellow: 1,
  green: 0,
};

export const flagClasses: Record<FlagLevel, string> = {
  red: "bg-red-100 text-red-800 ring-red-200",
  orange: "bg-orange-100 text-orange-800 ring-orange-200",
  yellow: "bg-amber-100 text-amber-800 ring-amber-200",
  green: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

export const sentimentClasses: Record<SentimentLabel, string> = {
  negative: "bg-red-50 text-red-700 ring-red-200",
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  positive: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  unknown: "bg-zinc-100 text-zinc-600 ring-zinc-200",
};

export function flagFromRisk(score: number): FlagLevel {
  if (score >= 85) return "red";
  if (score >= 70) return "orange";
  if (score >= 45) return "yellow";
  return "green";
}
