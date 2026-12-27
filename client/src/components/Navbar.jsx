export default function Navbar({
  title,
  subtitle,
  onRefresh,
  onPrimaryAction,
  primaryActionLabel = '+ Add Book',
  refreshing = false,
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="m-0 font-serif text-2xl leading-tight font-bold text-ink sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 mb-0 text-sm text-ink-muted">{subtitle}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-hairline-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>

        {onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            {primaryActionLabel}
          </button>
        )}
      </div>
    </header>
  );
}
