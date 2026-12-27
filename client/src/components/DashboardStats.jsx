export default function DashboardStats({
  books = [],
  membersCount = 0,
  isDbReady = false,
  membersReady = false,
}) {
  const totalTitles = books.length;
  const availableCopies = books.reduce(
    (sum, book) => sum + (Number(book.availableCopies) || 0),
    0
  );
  const issuedCopies = books.reduce((sum, book) => {
    const total = Number(book.totalCopies);
    const available = Number(book.availableCopies) || 0;
    if (!Number.isFinite(total)) return sum;
    return sum + Math.max(0, total - available);
  }, 0);

  const cards = [
    {
      label: 'Total Books',
      value: isDbReady ? totalTitles : '—',
      meta: isDbReady ? 'Unique catalog titles' : 'Waiting for MongoDB',
      accent: 'text-ink',
    },
    {
      label: 'Available Copies',
      value: isDbReady ? availableCopies : '—',
      meta: isDbReady ? 'Ready to issue now' : 'Waiting for MongoDB',
      accent: 'text-emerald-800',
    },
    {
      label: 'Issued Books',
      value: isDbReady ? issuedCopies : '—',
      meta: isDbReady ? 'Total minus available' : 'Waiting for MongoDB',
      accent: 'text-amber-800',
    },
    {
      label: 'Registered Members',
      value: membersReady ? membersCount : '—',
      meta: membersReady ? 'Live from /api/members' : 'Waiting for MongoDB',
      accent: 'text-forest',
    },
  ];

  return (
    <section
      aria-label="Library statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => (
        <article
          key={card.label}
          className="flex flex-col gap-1 rounded-xl border border-hairline bg-surface px-5 py-4 shadow-xs"
        >
          <span className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
            {card.label}
          </span>
          <strong className={`font-serif text-3xl leading-tight font-bold ${card.accent}`}>
            {card.value}
          </strong>
          <span className="text-xs text-ink-muted">{card.meta}</span>
        </article>
      ))}
    </section>
  );
}
