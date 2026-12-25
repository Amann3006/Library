export default function StatusBanner({ health, healthError, onRefresh }) {
  if (healthError) {
    return (
      <div className="banner banner-error" role="alert">
        <div>
          <strong>Backend unreachable.</strong> {healthError}
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
          Retry
        </button>
      </div>
    );
  }

  if (health && !health.database?.connected) {
    return (
      <div className="banner banner-warning" role="status">
        <div>
          <strong>API connected, MongoDB {health.database?.state || 'disconnected'}.</strong>{' '}
          The server is running cleanly, and book endpoints return <code>503</code> until MongoDB is reachable via{' '}
          <code>server/.env</code>.
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
          Recheck
        </button>
      </div>
    );
  }

  return null;
}
