export function SourceBadge({ source }: { source: string }) {
  return (
    <span className="inline-flex max-w-full items-center rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
      <span className="truncate">{source || "Unknown"}</span>
    </span>
  );
}
