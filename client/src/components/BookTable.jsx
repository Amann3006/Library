export default function BookTable({
  caption,
  books,
  loading,
  error,
  searchTerm,
  onEdit,
  onDelete,
  onAddFirst,
  onRetry,
  compact = false,
}) {
  if (loading) {
    return (
      <div className="state-box" role="status" aria-live="polite">
        <p className="state-title">Loading books…</p>
        <p className="state-desc">Fetching catalog data through the Vite /api proxy.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-box state-box-error" role="alert">
        <p className="state-title">Could not load books</p>
        <p className="state-desc">{error}</p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="state-box">
        <p className="state-title">
          {searchTerm.trim() ? 'No matching books found' : 'Your catalog is empty'}
        </p>
        <p className="state-desc">
          {searchTerm.trim()
            ? `No titles or authors matched "${searchTerm.trim()}". Try another search term.`
            : 'Add your first book to start managing the library collection.'}
        </p>
        {!searchTerm.trim() && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddFirst}>
            Add first book
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={compact ? 'recent-books-caption' : 'catalog-books-caption'}
      className="table-wrapper"
    >
      <table className="books-table">
        <caption
          id={compact ? 'recent-books-caption' : 'catalog-books-caption'}
          className="visually-hidden"
        >
          {caption}
        </caption>
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Author</th>
            <th scope="col">ISBN</th>
            <th scope="col">Category</th>
            <th scope="col" className="num-col">Copies</th>
            <th scope="col" className="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {books.map((book) => (
            <tr key={book._id}>
              <th scope="row" className="title-cell">{book.title}</th>
              <td data-label="Author">{book.author}</td>
              <td data-label="ISBN" className="mono-cell">{book.isbn}</td>
              <td data-label="Category">
                <span className="category-pill">{book.category}</span>
              </td>
              <td data-label="Copies" className="num-col">
                <span className={book.availableCopies === 0 ? 'copies-empty' : 'copies-ok'}>
                  {book.availableCopies}
                </span>
              </td>
              <td data-label="Actions" className="actions-col">
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onEdit(book)}
                    aria-label={`Edit ${book.title}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => onDelete(book)}
                    aria-label={`Delete ${book.title}`}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
