import BookTable from '../components/BookTable.jsx';
import DashboardStats from '../components/DashboardStats.jsx';
import SearchBar from '../components/SearchBar.jsx';

export default function Dashboard({
  books,
  allBooks,
  membersCount,
  isDbReady,
  membersReady,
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
  onViewAllBooks,
  canEdit = true,
  canDelete = true,
  activeBorrowsByBookId = {},
}) {
  return (
    <div className="space-y-6">
      <DashboardStats
        books={allBooks}
        membersCount={membersCount}
        isDbReady={isDbReady}
        membersReady={membersReady}
      />

      <section
        aria-labelledby="recent-books-heading"
        className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline px-5 py-4">
          <div>
            <h2 id="recent-books-heading" className="m-0 text-base font-semibold text-ink">
              Recent Books
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-ink-muted">
              {isDbReady
                ? `Showing ${Math.min(books.length, 5)} of ${books.length} matching records.`
                : 'Catalog records appear automatically once MongoDB is connected.'}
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
            <button
              type="button"
              onClick={onViewAllBooks}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-forest transition hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              View all
            </button>
          </div>
        </div>

        <BookTable
          caption="Recently added books"
          books={books.slice(0, 5)}
          loading={loading}
          error={error}
          searchTerm={searchValue}
          categoryFilter={categoryValue}
          viewMode="table"
          onEdit={onEditBook}
          onDelete={onDeleteBook}
          onAddFirst={canEdit ? onAddBook : undefined}
          onRetry={onRetry}
          canEdit={canEdit}
          canDelete={canDelete}
          activeBorrowsByBookId={activeBorrowsByBookId}
        />
      </section>
    </div>
  );
}
