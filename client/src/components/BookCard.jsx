export function getAvailabilityMeta(book) {
  const status =
    book.availabilityStatus ||
    (book.availableCopies === 0
      ? 'Out of Stock'
      : typeof book.totalCopies === 'number' && book.availableCopies < book.totalCopies
        ? 'Partially Available'
        : 'Available');

  if (status === 'Out of Stock') {
    return { status, badgeClass: 'bg-red-100 text-red-800', countClass: 'text-red-700' };
  }
  if (status === 'Partially Available') {
    return { status, badgeClass: 'bg-amber-100 text-amber-800', countClass: 'text-amber-800' };
  }
  return { status, badgeClass: 'bg-emerald-100 text-emerald-800', countClass: 'text-emerald-800' };
}

export default function BookCard({
  book,
  onEdit,
  onDelete,
  variant = 'card',
  canEdit = true,
  canDelete = true,
  activeBorrowers = [],
}) {
  const { status, badgeClass, countClass } = getAvailabilityMeta(book);
  const copiesLabel =
    typeof book.totalCopies === 'number'
      ? `${book.availableCopies} / ${book.totalCopies}`
      : String(book.availableCopies ?? 0);

  if (variant === 'row') {
    return (
      <tr className="border-b border-hairline transition-colors hover:bg-subtle/70">
        <th scope="row" className="px-4 py-3 text-left text-sm font-semibold text-ink">
          <div>{book.title}</div>
          {book.publishedYear && (
            <span className="block text-xs font-normal text-ink-muted">Published {book.publishedYear}</span>
          )}
          {activeBorrowers.length > 0 && (
            <span className="mt-0.5 block text-xs font-normal text-amber-800">
              Borrowed by: {activeBorrowers.join(', ')}
            </span>
          )}
        </th>
        <td className="px-4 py-3 text-sm text-ink">{book.author}</td>
        <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-ink-muted">
          {book.isbn}
        </td>
        <td className="px-4 py-3">
          <span className="inline-block rounded-full bg-forest-tint px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-forest">
            {book.category}
          </span>
        </td>
        <td className="px-4 py-3 text-right text-sm whitespace-nowrap">
          <span className={`font-semibold ${countClass}`}>{copiesLabel}</span>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
            {status}
          </span>
        </td>
        <td className="px-4 py-3 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-1">
            {canEdit && (
              <button
                type="button"
                onClick={() => onEdit?.(book)}
                aria-label={`Edit ${book.title}`}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-forest transition hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                Edit
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete?.(book)}
                aria-label={`Delete ${book.title}`}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              >
                Delete
              </button>
            )}
            {!canEdit && !canDelete && (
              <span className="text-xs text-ink-muted">View only</span>
            )}
          </div>
        </td>
      </tr>
    );
  }

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-hairline bg-surface p-4 shadow-xs transition hover:border-hairline-strong">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <span className="inline-block rounded-full bg-forest-tint px-2.5 py-0.5 text-xs font-medium text-forest">
            {book.category}
          </span>
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
            {status}
          </span>
        </div>

        <div>
          <h3 className="m-0 font-serif text-base leading-snug font-bold text-ink">
            {book.title}
          </h3>
          <p className="mt-0.5 mb-0 text-sm text-ink-muted">{book.author}</p>
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-hairline pt-2 text-xs">
          <div>
            <dt className="text-ink-muted">ISBN</dt>
            <dd className="m-0 font-mono text-ink">{book.isbn}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Copies</dt>
            <dd className={`m-0 font-semibold ${countClass}`}>{copiesLabel}</dd>
          </div>
          {book.publishedYear && (
            <div>
              <dt className="text-ink-muted">Published</dt>
              <dd className="m-0 text-ink">{book.publishedYear}</dd>
            </div>
          )}
          {activeBorrowers.length > 0 && (
            <div className="col-span-2">
              <dt className="text-ink-muted">Borrowed by</dt>
              <dd className="m-0 font-medium text-amber-800">{activeBorrowers.join(', ')}</dd>
            </div>
          )}
        </dl>
      </div>

      {(canEdit || canDelete) && (
        <div className="flex items-center justify-end gap-2 border-t border-hairline pt-3">
          {canEdit && (
            <button
              type="button"
              onClick={() => onEdit?.(book)}
              aria-label={`Edit ${book.title}`}
              className="rounded-lg border border-hairline-strong px-3 py-1.5 text-xs font-medium text-forest transition hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              Edit
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete?.(book)}
              aria-label={`Delete ${book.title}`}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              Delete
            </button>
          )}
        </div>
      )}
    </article>
  );
}
