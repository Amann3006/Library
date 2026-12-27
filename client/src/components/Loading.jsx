export default function Loading({ title = 'Loading…', description = 'Fetching live data from the API.' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center" role="status" aria-live="polite">
      <div
        className="h-7 w-7 animate-spin rounded-full border-2 border-hairline-strong border-t-forest"
        aria-hidden="true"
      />
      <p className="m-0 text-sm font-semibold text-ink">{title}</p>
      <p className="m-0 text-xs text-ink-muted">{description}</p>
    </div>
  );
}
