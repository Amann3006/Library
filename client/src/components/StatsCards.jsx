export default function StatsCards({ books, health, healthError, isDbReady }) {
  const totalTitles = books.length;
  const totalCopies = books.reduce((sum, book) => sum + (Number(book.availableCopies) || 0), 0);
  const categories = new Set(books.map((book) => book.category?.trim()).filter(Boolean)).size;

  const statusLabel = healthError
    ? 'Offline'
    : !health
      ? 'Checking…'
      : health.database?.connected
        ? 'Connected'
        : 'DB Disconnected';

  const statusTone = healthError
    ? 'tone-error'
    : health?.database?.connected
      ? 'tone-ok'
      : health
        ? 'tone-warn'
        : '';

  return (
    <section className="stats-grid" aria-label="Library summary">
      <article className="stat-card">
        <span className="stat-label">Book Titles</span>
        <strong className="stat-value">{isDbReady ? totalTitles : '—'}</strong>
        <span className="stat-meta">{isDbReady ? 'Unique catalog records' : 'Waiting for MongoDB'}</span>
      </article>

      <article className="stat-card">
        <span className="stat-label">Available Copies</span>
        <strong className="stat-value">{isDbReady ? totalCopies : '—'}</strong>
        <span className="stat-meta">{isDbReady ? 'Total copies on hand' : 'Waiting for MongoDB'}</span>
      </article>

      <article className="stat-card">
        <span className="stat-label">Categories</span>
        <strong className="stat-value">{isDbReady ? categories : '—'}</strong>
        <span className="stat-meta">{isDbReady ? 'Distinct subjects' : 'Waiting for MongoDB'}</span>
      </article>

      <article className="stat-card">
        <span className="stat-label">Database Status</span>
        <strong className={`stat-value stat-status ${statusTone}`}>{statusLabel}</strong>
        <span className="stat-meta">
          {healthError
            ? 'API proxy unreachable'
            : health?.database?.connected
              ? 'Live via /api/health'
              : 'Check MONGODB_URI'}
        </span>
      </article>
    </section>
  );
}
