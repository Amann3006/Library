import { useCallback, useEffect, useState } from 'react';
import {
  checkHealth,
  createBook,
  deleteBook,
  getBooks,
  updateBook,
} from './api/booksApi.js';
import BookFormModal from './components/BookFormModal.jsx';
import BookTable from './components/BookTable.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import HealthPanel from './components/HealthPanel.jsx';
import StatsCards from './components/StatsCards.jsx';
import StatusBanner from './components/StatusBanner.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'catalog', label: 'Books Catalog' },
  { id: 'health', label: 'API Health' },
];

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');

  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState('');
  const [healthLoading, setHealthLoading] = useState(false);

  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [toast, setToast] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formDetails, setFormDetails] = useState([]);

  const [bookToDelete, setBookToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const data = await checkHealth();
      setHealth(data);
      setHealthError('');
      return data;
    } catch (error) {
      setHealth(null);
      setHealthError(error.message);
      return null;
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const loadBooks = useCallback(async (search = '') => {
    setBooksLoading(true);
    try {
      const data = await getBooks(search);
      setBooks(Array.isArray(data?.data) ? data.data : []);
      setBooksError('');
    } catch (error) {
      setBooks([]);
      setBooksError(error.message);
    } finally {
      setBooksLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  // Debounce search input so we don't fire a request on every single keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    loadBooks(searchQuery);
  }, [loadBooks, searchQuery]);

  const handleRefreshAll = async () => {
    await Promise.all([loadHealth(), loadBooks(searchQuery)]);
  };

  const openAddModal = () => {
    setEditingBook(null);
    setFormError('');
    setFormDetails([]);
    setFormOpen(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setFormError('');
    setFormDetails([]);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    setFormError('');
    setFormDetails([]);
    try {
      if (editingBook) {
        await updateBook(editingBook._id, payload);
        showToast('success', `Updated "${payload.title}".`);
      } else {
        await createBook(payload);
        showToast('success', `Added "${payload.title}" to the catalog.`);
      }
      setFormOpen(false);
      setEditingBook(null);
      await loadBooks(searchQuery);
    } catch (error) {
      setFormError(error.message);
      setFormDetails(error.details || []);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async (book) => {
    if (!book) return;
    setDeleting(true);
    try {
      await deleteBook(book._id);
      setBookToDelete(null);
      showToast('success', `Deleted "${book.title}".`);
      await loadBooks(searchQuery);
    } catch (error) {
      setBookToDelete(null);
      showToast('error', error.message);
    } finally {
      setDeleting(false);
    }
  };

  const isDbReady = Boolean(health?.database?.connected) && !booksError;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">L</div>
          <div>
            <p className="brand-name">LibraryMS</p>
            <p className="brand-sub">Catalog Console</p>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="nav-list">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeView === item.id ? 'is-active' : ''}`}
              aria-current={activeView === item.id ? 'page' : undefined}
              onClick={() => setActiveView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span
            className={`status-dot ${
              healthError
                ? 'dot-error'
                : health?.database?.connected
                  ? 'dot-ok'
                  : 'dot-warn'
            }`}
            aria-hidden="true"
          />
          <span>
            {healthError
              ? 'API Offline'
              : health?.database?.connected
                ? 'MongoDB Connected'
                : 'MongoDB Disconnected'}
          </span>
        </div>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <div>
            <h1 className="page-title">
              {activeView === 'dashboard'
                ? 'Library Dashboard'
                : activeView === 'catalog'
                  ? 'Books Catalog'
                  : 'System Health'}
            </h1>
            <p className="page-subtitle">
              {activeView === 'dashboard'
                ? 'Overview of your catalog and live backend connection status.'
                : activeView === 'catalog'
                  ? 'Add, search, edit, and remove books via the Express REST API.'
                  : 'Inspect the live /api/health response and Vite proxy connectivity.'}
            </p>
          </div>
          <div className="header-actions">
            <button type="button" className="btn btn-secondary" onClick={handleRefreshAll}>
              Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              + Add Book
            </button>
          </div>
        </header>

        {toast && (
          <div
            className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
            role="status"
            aria-live="polite"
          >
            <span>{toast.message}</span>
            <button
              type="button"
              className="toast-dismiss"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        <StatusBanner
          health={health}
          healthError={healthError}
          onRefresh={handleRefreshAll}
        />

        {activeView === 'dashboard' && (
          <>
            <StatsCards
              books={books}
              health={health}
              healthError={healthError}
              isDbReady={isDbReady}
            />

            <section className="panel" aria-labelledby="recent-heading">
              <div className="panel-header">
                <div>
                  <h2 id="recent-heading" className="panel-title">Recent Books</h2>
                  <p className="panel-subtitle">
                    {isDbReady
                      ? `Showing ${Math.min(books.length, 5)} of ${books.length} catalog records.`
                      : 'Catalog records appear automatically once MongoDB is connected.'}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setActiveView('catalog')}
                >
                  View all
                </button>
              </div>

              <BookTable
                caption="Recently added books"
                books={books.slice(0, 5)}
                loading={booksLoading}
                error={booksError}
                searchTerm=""
                onEdit={openEditModal}
                onDelete={setBookToDelete}
                onAddFirst={openAddModal}
                onRetry={handleRefreshAll}
                compact
              />
            </section>
          </>
        )}

        {activeView === 'catalog' && (
          <section className="panel" aria-labelledby="catalog-heading">
            <div className="panel-header panel-header-wrap">
              <div>
                <h2 id="catalog-heading" className="panel-title">All Books</h2>
                <p className="panel-subtitle">
                  Search by title or author. Changes are persisted to MongoDB.
                </p>
              </div>

              <search>
                <form
                  className="search-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setSearchQuery(searchInput);
                  }}
                >
                  <label htmlFor="book-search" className="visually-hidden">
                    Search books by title or author
                  </label>
                  <input
                    id="book-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search title or author…"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck="false"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setSearchInput('');
                        setSearchQuery('');
                      }}
                    >
                      Clear
                    </button>
                  )}
                </form>
              </search>
            </div>

            <BookTable
              caption="Complete library book catalog"
              books={books}
              loading={booksLoading}
              error={booksError}
              searchTerm={searchQuery}
              onEdit={openEditModal}
              onDelete={setBookToDelete}
              onAddFirst={openAddModal}
              onRetry={handleRefreshAll}
            />
          </section>
        )}

        {activeView === 'health' && (
          <HealthPanel
            health={health}
            healthError={healthError}
            loading={healthLoading}
            onRefresh={loadHealth}
          />
        )}
      </main>

      <BookFormModal
        isOpen={formOpen}
        book={editingBook}
        submitting={submitting}
        serverError={formError}
        serverDetails={formDetails}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        book={bookToDelete}
        deleting={deleting}
        onCancel={() => setBookToDelete(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
