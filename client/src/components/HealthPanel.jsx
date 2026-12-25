import { API_BASE_URL } from '../api/http.js';

export default function HealthPanel({ health, healthError, loading, onRefresh }) {
  return (
    <section className="panel" aria-labelledby="health-heading">
      <div className="panel-header">
        <div>
          <h2 id="health-heading" className="panel-title">API &amp; Database Health</h2>
          <p className="panel-subtitle">
            Requests go to <code>{API_BASE_URL}/health</code> and are forwarded by Vite proxy during development.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onRefresh} disabled={loading}>
          {loading ? 'Checking…' : 'Run Health Check'}
        </button>
      </div>

      {healthError ? (
        <div className="state-box state-box-error" role="alert">
          <p className="state-title">Health check failed</p>
          <p className="state-desc">{healthError}</p>
        </div>
      ) : health ? (
        <div className="health-grid">
          <dl className="health-meta">
            <div>
              <dt>API Status</dt>
              <dd className={health.status === 'ok' ? 'tone-ok' : 'tone-warn'}>
                {health.status}
              </dd>
            </div>
            <div>
              <dt>MongoDB State</dt>
              <dd className={health.database?.connected ? 'tone-ok' : 'tone-warn'}>
                {health.database?.state}
              </dd>
            </div>
            <div>
              <dt>Environment</dt>
              <dd>{health.environment}</dd>
            </div>
            <div>
              <dt>Uptime</dt>
              <dd>{health.uptimeSeconds}s</dd>
            </div>
            <div>
              <dt>Last Checked</dt>
              <dd>{new Date(health.timestamp).toLocaleTimeString()}</dd>
            </div>
          </dl>

          <div className="health-json">
            <span className="json-label">Raw /api/health response</span>
            <pre>{JSON.stringify(health, null, 2)}</pre>
          </div>
        </div>
      ) : (
        <div className="state-box">
          <p className="state-title">Checking server status…</p>
        </div>
      )}
    </section>
  );
}
