import { API_BASE_URL } from '../api/http.js';
import Loading from './Loading.jsx';

export default function HealthPanel({ health, healthError, loading, onRefresh }) {
  return (
    <section className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-xs" aria-labelledby="health-heading">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
        <div>
          <h2 id="health-heading" className="m-0 text-base font-semibold text-ink">
            API &amp; Database Health
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-ink-muted">
            Requests go to <code className="rounded bg-subtle px-1 py-0.5 font-mono">{API_BASE_URL}/health</code> and are forwarded by Vite proxy during development.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="rounded-lg bg-forest px-3.5 py-2 text-xs font-medium text-white transition hover:bg-forest-dark disabled:opacity-60"
        >
          {loading ? 'Checking…' : 'Run Health Check'}
        </button>
      </div>

      {loading && !health ? (
        <Loading title="Checking server status…" description="Contacting /api/health." />
      ) : healthError ? (
        <div role="alert" className="px-6 py-10 text-center">
          <p className="m-0 text-sm font-semibold text-red-800">Health check failed</p>
          <p className="mt-1 mb-0 text-xs text-ink-muted">{healthError}</p>
        </div>
      ) : health ? (
        <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-2">
          <dl className="m-0 flex flex-col gap-3">
            <div className="flex justify-between gap-4 border-b border-hairline pb-2.5 text-sm">
              <dt className="text-ink-muted">API Status</dt>
              <dd className={`m-0 font-semibold ${health.status === 'ok' ? 'text-emerald-800' : 'text-amber-800'}`}>
                {health.status}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-hairline pb-2.5 text-sm">
              <dt className="text-ink-muted">MongoDB State</dt>
              <dd className={`m-0 font-semibold ${health.database?.connected ? 'text-emerald-800' : 'text-amber-800'}`}>
                {health.database?.state}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-hairline pb-2.5 text-sm">
              <dt className="text-ink-muted">Environment</dt>
              <dd className="m-0 font-semibold text-ink">{health.environment}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-hairline pb-2.5 text-sm">
              <dt className="text-ink-muted">Uptime</dt>
              <dd className="m-0 font-semibold text-ink">{health.uptimeSeconds}s</dd>
            </div>
            <div className="flex justify-between gap-4 text-sm">
              <dt className="text-ink-muted">Last Checked</dt>
              <dd className="m-0 font-semibold text-ink">
                {new Date(health.timestamp).toLocaleTimeString()}
              </dd>
            </div>
          </dl>

          <div className="overflow-auto rounded-lg bg-[#1c221f] p-4 text-[#e6efe9]">
            <span className="mb-2 block text-[11px] font-semibold tracking-wider text-[#9db2a5] uppercase">
              Raw /api/health response
            </span>
            <pre className="m-0 font-mono text-xs leading-relaxed">
              {JSON.stringify(health, null, 2)}
            </pre>
          </div>
        </div>
      ) : null}
    </section>
  );
}
