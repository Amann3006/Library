import { useState } from 'react';
import BookTable from '../components/BookTable.jsx';
import SearchBar from '../components/SearchBar.jsx';

export default function Books({
  books,
  loading,
  error,
  searchValue,
  categoryValue,
  categories,
  onSearchChange,
  onCategoryChange,
  onEditBook,
  onDeleteBook,
  onAddBook,
  onRetry,
  canEdit = true,
  canDelete = true,
  activeBorrowsByBookId = {},
}) {
  const [viewMode, setViewMode] = useState('table');

  return (
    <section
      aria-labelledby="books-catalog-heading"
      className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline px-5 py-4">
        <div>
          <h2 id="books-catalog-heading" className="m-0 text-base font-semibold text-ink">
            All Books
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-ink-muted">
            Search by title or author, filter by category, or switch between table and card views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SearchBar
            searchValue={searchValue}
            onSearchChange={onSearchChange}
            categoryValue={categoryValue}
            categories={categories}
            onCategoryChange={onCategoryChange}
          />

          <div
            role="group"
            aria-label="Catalog layout"
            className="inline-flex rounded-lg border border-hairline-strong bg-subtle p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-surface text-forest shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Table
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'cards'}
              onClick={() => setViewMode('cards')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                viewMode === 'cards'
                  ? 'bg-surface text-forest shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Cards
            </button>
          </div>
        </div>
      </div>

      <BookTable
        caption="Complete library book catalog"
        books={books}
        loading={loading}
        error={error}
        searchTerm={searchValue}
        categoryFilter={categoryValue}
        viewMode={viewMode}
        onEdit={onEditBook}
        onDelete={onDeleteBook}
        onAddFirst={canEdit ? onAddBook : undefined}
        onRetry={onRetry}
        canEdit={canEdit}
        canDelete={canDelete}
        activeBorrowsByBookId={activeBorrowsByBookId}
      />
    </section>
  );
}
