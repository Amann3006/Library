import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  checkHealth,
  createBook,
  deleteBook,
  getBooks,
  updateBook,
} from './services/bookService.js';
import {
  createMember,
  deleteMember,
  getMembers,
  updateMember,
} from './services/memberService.js';
import { useAuth } from './context/AuthContext.jsx';
import BookForm from './components/BookForm.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import HealthPanel from './components/HealthPanel.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Sidebar from './components/Sidebar.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import Books from './pages/Books.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Members from './pages/Members.jsx';
import Signup from './pages/Signup.jsx';

const PAGE_META = {
  dashboard: {
    title: 'Library Dashboard',
    subtitle: 'Overview of your catalog, issued copies, members, and backend health.',
  },
  books: {
    title: 'Books Catalog',
    subtitle: 'Add, search, filter, edit, and remove books via the Express REST API.',
  },
  members: {
    title: 'Members Directory',
    subtitle: 'Register library members and manage active membership status.',
  },
  health: {
    title: 'System Health',
    subtitle: 'Inspect the live /api/health response and Vite proxy connectivity.',
  },
};

function LibraryConsole() {
  const { user, logout } = useAuth();
  const canEditBooks = user?.role === 'admin' || user?.role === 'librarian';
  const canDelete = user?.role === 'admin';
  const canManageMembers = canEditBooks;

  const [activeView, setActiveView] = useState('dashboard');

  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState('');
  const [healthLoading, setHealthLoading] = useState(false);

  const [allBooks, setAllBooks] = useState([]);
  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState('');

  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [memberSubmitting, setMemberSubmitting] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [toast, setToast] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formDetails, setFormDetails] = useState([]);

  const [deleteTarget, setDeleteTarget] = useState(null);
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
    } catch (error) {
      setHealth(null);
      setHealthError(error.message);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const loadBooks = useCallback(async (search = '', category = 'all') => {
    setBooksLoading(true);
    try {
      const result = await getBooks({ search, category });
      setBooks(Array.isArray(result?.data) ? result.data : []);
      if (!search.trim()) {
        setAllBooks(Array.isArray(result?.allBooks) ? result.allBooks : []);
      }
      setBooksError('');
    } catch (error) {
      setBooks([]);
      setBooksError(error.message);
    } finally {
      setBooksLoading(false);
    }
  }, []);

  const loadMembers = useCallback(async () => {
    if (!canManageMembers) {
      setMembers([]);
      setMembersError('');
      setMembersLoading(false);
      return;
    }
    setMembersLoading(true);
    try {
      const result = await getMembers();
      setMembers(Array.isArray(result?.data) ? result.data : []);
      setMembersError('');
    } catch (error) {
      setMembers([]);
      setMembersError(error.message);
    } finally {
      setMembersLoading(false);
    }
  }, [canManageMembers]);

  useEffect(() => {
    loadHealth();
    loadMembers();
  }, [loadHealth, loadMembers]);

  // Debounce search input so we don't call the backend on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    loadBooks(searchQuery, categoryFilter);
  }, [loadBooks, searchQuery, categoryFilter]);

  const categories = useMemo(
    () =>
      [...new Set(allBooks.map((book) => book.category?.trim()).filter(Boolean))].sort(),
    [allBooks]
  );

  const handleRefreshAll = async () => {
    await Promise.all([loadHealth(), loadBooks(searchQuery, categoryFilter), loadMembers()]);
  };

  const openAddBook = () => {
    setEditingBook(null);
    setFormError('');
    setFormDetails([]);
    setFormOpen(true);
  };

  const openEditBook = (book) => {
    setEditingBook(book);
    setFormError('');
    setFormDetails([]);
    setFormOpen(true);
  };

  const handleBookSubmit = async (payload) => {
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
      await loadBooks(searchQuery, categoryFilter);
    } catch (error) {
      setFormError(error.message);
      setFormDetails(error.details || []);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMember = async (payload) => {
    setMemberSubmitting(true);
    try {
      await createMember(payload);
      showToast('success', `Registered "${payload.name}".`);
      await loadMembers();
      return true;
    } catch (error) {
      showToast('error', error.message);
      return false;
    } finally {
      setMemberSubmitting(false);
    }
  };

  const handleToggleMemberActive = async (member) => {
    try {
      await updateMember(member._id, { isActive: !member.isActive });
      showToast(
        'success',
        `${member.name} is now ${!member.isActive ? 'active' : 'inactive'}.`
      );
      await loadMembers();
    } catch (error) {
      showToast('error', error.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'book') {
        await deleteBook(deleteTarget.item._id);
        showToast('success', `Deleted "${deleteTarget.item.title}".`);
        await loadBooks(searchQuery, categoryFilter);
      } else {
        await deleteMember(deleteTarget.item._id);
        showToast('success', `Removed member "${deleteTarget.item.name}".`);
        await loadMembers();
      }
      setDeleteTarget(null);
    } catch (error) {
      setDeleteTarget(null);
      showToast('error', error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const isDbReady = Boolean(health?.database?.connected) && !booksError;
  const membersReady = canManageMembers && Boolean(health?.database?.connected) && !membersError;
  const pageMeta = PAGE_META[activeView] || PAGE_META.dashboard;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        health={health}
        healthError={healthError}
        user={user}
        onLogout={handleLogout}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Navbar
          title={pageMeta.title}
          subtitle={pageMeta.subtitle}
          onRefresh={handleRefreshAll}
          onPrimaryAction={canEditBooks ? openAddBook : undefined}
          refreshing={booksLoading || healthLoading || membersLoading}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm ${
              toast.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-lg leading-none text-current"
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
          <Dashboard
            books={books}
            allBooks={allBooks}
            membersCount={members.length}
            isDbReady={isDbReady}
            membersReady={membersReady}
            loading={booksLoading}
            error={booksError}
            searchValue={searchInput}
            categoryValue={categoryFilter}
            categories={categories}
            canEdit={canEditBooks}
            canDelete={canDelete}
            onSearchChange={setSearchInput}
            onCategoryChange={setCategoryFilter}
            onEditBook={openEditBook}
            onDeleteBook={(book) => setDeleteTarget({ type: 'book', item: book })}
            onAddBook={openAddBook}
            onRetry={handleRefreshAll}
            onViewAllBooks={() => setActiveView('books')}
          />
        )}

        {activeView === 'books' && (
          <Books
            books={books}
            loading={booksLoading}
            error={booksError}
            searchValue={searchInput}
            categoryValue={categoryFilter}
            categories={categories}
            canEdit={canEditBooks}
            canDelete={canDelete}
            onSearchChange={setSearchInput}
            onCategoryChange={setCategoryFilter}
            onEditBook={openEditBook}
            onDeleteBook={(book) => setDeleteTarget({ type: 'book', item: book })}
            onAddBook={openAddBook}
            onRetry={handleRefreshAll}
          />
        )}

        {activeView === 'members' && (
          <ProtectedRoute allowedRoles={['admin', 'librarian']}>
            <Members
              members={members}
              loading={membersLoading}
              error={membersError}
              submitting={memberSubmitting}
              canDelete={canDelete}
              onAddMember={handleAddMember}
              onToggleActive={handleToggleMemberActive}
              onDeleteMember={(member) => setDeleteTarget({ type: 'member', item: member })}
              onRetry={loadMembers}
            />
          </ProtectedRoute>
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

      {canEditBooks && (
        <BookForm
          isOpen={formOpen}
          book={editingBook}
          submitting={submitting}
          serverError={formError}
          serverDetails={formDetails}
          onClose={() => setFormOpen(false)}
          onSubmit={handleBookSubmit}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title={deleteTarget?.type === 'member' ? 'Remove Member?' : 'Delete Book?'}
          message={
            deleteTarget?.type === 'member'
              ? `Remove "${deleteTarget.item.name}" (${deleteTarget.item.email}) from the member directory? This action cannot be undone.`
              : deleteTarget?.item
                ? `Remove "${deleteTarget.item.title}" by ${deleteTarget.item.author} from the catalog? This action cannot be undone.`
                : ''
          }
          confirmLabel={deleteTarget?.type === 'member' ? 'Remove Member' : 'Delete Book'}
          deleting={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}

export default function App() {
  const { isAuthenticated, loading } = useAuth();
  const [authView, setAuthView] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname === '/signup' ? 'signup' : 'login'
  );

  useEffect(() => {
    if (loading || typeof window === 'undefined') return;
    if (!isAuthenticated) {
      const targetPath = authView === 'signup' ? '/signup' : '/login';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    } else if (window.location.pathname === '/login' || window.location.pathname === '/signup') {
      window.history.replaceState(null, '', '/');
    }
  }, [isAuthenticated, loading, authView]);

  const authFallback =
    authView === 'signup' ? (
      <Signup onSwitchToLogin={() => setAuthView('login')} />
    ) : (
      <Login onSwitchToSignup={() => setAuthView('signup')} />
    );

  return (
    <ProtectedRoute fallback={authFallback}>
      <LibraryConsole />
    </ProtectedRoute>
  );
}
