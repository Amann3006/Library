const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'books', label: 'Books Catalog' },
  { id: 'members', label: 'Members' },
  { id: 'health', label: 'API Health' },
];

export default function Sidebar({ activeView, onSelectView, health, healthError }) {
  const statusDotClass = healthError
    ? 'bg-red-600'
    : health?.database?.connected
      ? 'bg-emerald-700'
      : 'bg-amber-600';

  const statusLabel = healthError
    ? 'API Offline'
    : health?.database?.connected
      ? 'MongoDB Connected'
      : 'MongoDB Disconnected';

  return (
    <aside className="flex flex-col gap-5 border-b border-hairline bg-surface px-4 py-4 md:min-h-screen md:border-r md:border-b-0 md:px-4 md:py-6">
      <div className="flex items-center gap-3 px-1">
        <div
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-forest font-serif text-xl font-bold text-white"
          aria-hidden="true"
        >
          L
        </div>
        <div>
          <p className="m-0 font-serif text-lg leading-tight font-bold text-ink">LibraryMS</p>
          <p className="m-0 text-xs text-ink-muted">Catalog Console</p>
        </div>
      </div>

      <nav aria-label="Primary navigation" className="flex flex-wrap gap-1.5 md:flex-col">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectView(item.id)}
              className={`rounded-lg px-3.5 py-2.5 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest md:w-full ${
                isActive
                  ? 'bg-forest-tint font-semibold text-forest'
                  : 'font-medium text-ink-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 border-hairline px-2 pt-1 text-xs text-ink-muted md:mt-auto md:border-t md:pt-4">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusDotClass}`} aria-hidden="true" />
        <span>{statusLabel}</span>
      </div>
    </aside>
  );
}
