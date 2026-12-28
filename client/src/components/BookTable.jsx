import BookCard from './BookCard.jsx';
import Loading from './Loading.jsx';

export default function BookTable({
  caption = 'Library book catalog',
  books = [],
  loading = false,
  error = '',
  searchTerm = '',
  categoryFilter = 'all',
  viewMode = 'table',
  canEdit = true,
  canDelete = true,
  activeBorrowsByBookId = {},
  onEdit,
  onDelete,
  onAddFirst,
  onRetry,
}) {
  if (loading) {
    return (
      <Loading
        title="Loading books…"
        description="Fetching catalog data through the Vite /api proxy."
      />
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-10 text-center" role="alert">
        <p className="m-0 text-sm font-semibold text-red-800">Could not load books</p>
        <p className="m-0 max-w-md text-xs text-ink-muted">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-lg border border-hairline-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-subtle"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  if (books.length === 0) {
    const isFiltered = Boolean(searchTerm.trim()) || (categoryFilter && categoryFilter !== 'all');
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
        <p className="m-0 text-sm font-semibold text-ink">
          {isFiltered ? 'No matching books found' : 'No books in the catalog yet'}
        </p>
        <p className="m-0 max-w-md text-xs text-ink-muted">
          {isFiltered
            ? 'Try adjusting your search query or category filter.'
            : 'Add your first book to start managing the library collection.'}
        </p>
        {!isFiltered && onAddFirst && (
          <button
            type="button"
            onClick={onAddFirst}
            className="mt-2 rounded-lg bg-forest px-3.5 py-2 text-xs font-medium text-white transition hover:bg-forest-dark"
          >
            Add first book
          </button>
        )}
      </div>
    );
  }

  if (viewMode === 'cards') {
    return (
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {books.map((book) => (
          <BookCard
            key={book._id || book.isbn}
            book={book}
            variant="card"
            canEdit={canEdit}
            canDelete={canDelete}
            activeBorrowers={activeBorrowsByBookId[book._id] || []}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      {/* Mobile stacked card view */}
      <div className="grid grid-cols-1 gap-3 p-4 md:hidden">
        {books.map((book) => (
          <BookCard
            key={book._id || book.isbn}
            book={book}
            variant="card"
            canEdit={canEdit}
            canDelete={canDelete}
            activeBorrowers={activeBorrowsByBookId[book._id] || []}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>

      {/* Desktop semantic table view */}
      <div
        tabIndex={0}
        role="region"
        aria-label={caption}
        className="hidden overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest md:block"
      >
        <table className="w-full border-collapse text-left">
          <caption className="visually-hidden">{caption}</caption>
          <thead className="border-b border-hairline bg-subtle text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Title</th>
              <th scope="col" className="px-4 py-3 text-left">Author</th>
              <th scope="col" className="px-4 py-3 text-left">ISBN</th>
              <th scope="col" className="px-4 py-3 text-left">Category</th>
              <th scope="col" className="px-4 py-3 text-right">Copies</th>
              <th scope="col" className="px-4 py-3 text-left">Status</th>
              <th scope="col" className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => (
              <BookCard
                key={book._id || book.isbn}
                book={book}
                variant="row"
                canEdit={canEdit}
                canDelete={canDelete}
                activeBorrowers={activeBorrowsByBookId[book._id] || []}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
