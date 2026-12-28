import { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import { useLibrary } from './context/LibraryContext.jsx';
import BookForm from './components/BookForm.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import HealthPanel from './components/HealthPanel.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Sidebar from './components/Sidebar.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import Books from './pages/Books.jsx';
import Borrowing from './pages/Borrowing.jsx';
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
  borrowing: {
    title: 'Borrowing & Returns',
    subtitle: 'Issue books to active members and track populated borrowing history.',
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
  const {
    canEditBooks,
    canDelete,
    health,
    healthLoading,
    healthError,
    allBooks,
    books,
    booksLoading,
    booksError,
    members,
    membersLoading,
    membersError,
    borrows,
    borrowsLoading,
    borrowsError,
    activeBorrowsByBookId,
    searchInput,
    setSearchInput,
    categoryFilter,
    setCategoryFilter,
    categories,
    toast,
    showToast,
    dismissToast,
    isDbReady,
    membersReady,
    loadHealth,
    loadMembers,
    loadBorrows,
    refreshAll,
    addBook,
    editBook,
    removeBook,
    addMember,
    toggleMemberActive,
    removeMember,
    issueBorrow,
    returnBorrow,
  } = useLibrary();

  const [activeView, setActiveView] = useState('dashboard');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formDetails, setFormDetails] = useState([]);
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [borrowSubmitting, setBorrowSubmitting] = useState(false);
  const [returningId, setReturningId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
        await editBook(editingBook._id, payload);
      } else {
        await addBook(payload);
      }
      setFormOpen(false);
      setEditingBook(null);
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
      await addMember(payload);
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
      await toggleMemberActive(member);
    } catch (error) {
      showToast('error', error.message);
    }
  };

  const handleIssueBook = async (payload) => {
    setBorrowSubmitting(true);
    try {
      await issueBorrow(payload);
      return true;
    } catch (error) {
      showToast('error', error.message);
      return false;
    } finally {
      setBorrowSubmitting(false);
    }
  };

  const handleReturnBook = async (borrowId) => {
    setReturningId(borrowId);
    try {
      await returnBorrow(borrowId);
    } catch (error) {
      showToast('error', error.message);
    } finally {
      setReturningId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'book') {
        await removeBook(deleteTarget.item);
      } else {
        await removeMember(deleteTarget.item);
      }
      setDeleteTarget(null);
    } catch (error) {
      setDeleteTarget(null);
      showToast('error', error.message);
    } finally {
      setDeleting(false);
    }
  };

  const pageMeta = PAGE_META[activeView] || PAGE_META.dashboard;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        health={health}
        healthError={healthError}
        user={user}
        onLogout={logout}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Navbar
          title={pageMeta.title}
          subtitle={pageMeta.subtitle}
          onRefresh={refreshAll}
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
              onClick={dismissToast}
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
          onRefresh={refreshAll}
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
            activeBorrowsByBookId={activeBorrowsByBookId}
            onSearchChange={setSearchInput}
            onCategoryChange={setCategoryFilter}
            onEditBook={openEditBook}
            onDeleteBook={(book) => setDeleteTarget({ type: 'book', item: book })}
            onAddBook={openAddBook}
            onRetry={refreshAll}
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
            activeBorrowsByBookId={activeBorrowsByBookId}
            onSearchChange={setSearchInput}
            onCategoryChange={setCategoryFilter}
            onEditBook={openEditBook}
            onDeleteBook={(book) => setDeleteTarget({ type: 'book', item: book })}
            onAddBook={openAddBook}
            onRetry={refreshAll}
          />
        )}

        {activeView === 'borrowing' && (
          <ProtectedRoute allowedRoles={['admin', 'librarian']}>
            <Borrowing
              books={allBooks}
              members={members}
              borrows={borrows}
              loading={borrowsLoading}
              error={borrowsError}
              submitting={borrowSubmitting}
              returningId={returningId}
              onIssueBook={handleIssueBook}
              onReturnBook={handleReturnBook}
              onRetry={loadBorrows}
            />
          </ProtectedRoute>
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
