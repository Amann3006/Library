export default function StatusBanner({ health, healthError, onRefresh }) {
  if (healthError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
      >
        <div>
          <strong>Backend unreachable.</strong> {healthError}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-subtle"
        >
          Retry
        </button>
      </div>
    );
  }

  if (health && !health.database?.connected) {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
      >
        <div>
          <strong>API connected, MongoDB {health.database?.state || 'disconnected'}.</strong>{' '}
          Database routes return <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">503</code> until MongoDB is reachable via <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">server/.env</code>.
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-subtle"
        >
          Recheck
        </button>
      </div>
    );
  }

  return null;
}
