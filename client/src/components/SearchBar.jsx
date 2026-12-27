export default function SearchBar({
  searchValue = '',
  onSearchChange,
  categoryValue = 'all',
  categories = [],
  onCategoryChange,
  showCategoryFilter = true,
  placeholder = 'Search title or author…',
}) {
  const hasFilters = Boolean(searchValue) || (showCategoryFilter && categoryValue !== 'all');

  return (
    <div role="search">
      <form
        className="flex flex-wrap items-center gap-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          onSearchChange?.(searchValue);
        }}
      >
        <div className="min-w-52 flex-1 sm:flex-none">
          <label htmlFor="book-search-input" className="visually-hidden">
            Search books by title or author
          </label>
          <input
            id="book-search-input"
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange?.(event.target.value)}
            placeholder={placeholder}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck="false"
            className="min-h-10 w-full rounded-lg border border-hairline-strong bg-subtle px-3 py-2 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:w-64"
          />
        </div>

        {showCategoryFilter && (
          <div>
            <label htmlFor="book-category-filter" className="visually-hidden">
              Filter by category
            </label>
            <select
              id="book-category-filter"
              value={categoryValue}
              onChange={(event) => onCategoryChange?.(event.target.value)}
              className="min-h-10 rounded-lg border border-hairline-strong bg-subtle px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        )}

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              onSearchChange?.('');
              onCategoryChange?.('all');
            }}
            className="min-h-10 rounded-lg px-3 py-2 text-sm font-medium text-forest transition hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Clear
          </button>
        )}
      </form>
    </div>
  );
}
