import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { isRequestCanceled } from '../api/http.js';
import { clientConfig } from '../config/env.js';
import {
  checkHealth,
  createBook,
  deleteBook,
  getBooks,
  updateBook,
} from '../services/bookService.js';
import {
  createMember,
  deleteMember,
  getMembers,
  updateMember,
} from '../services/memberService.js';
import {
  getBorrows,
  issueBookRequest,
  returnBookRequest,
} from '../services/borrowService.js';
import { useAuth } from './AuthContext.jsx';

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const canEditBooks = user?.role === 'admin' || user?.role === 'librarian';
  const canDelete = user?.role === 'admin';
  const canManageMembers = canEditBooks;

  const isMountedRef = useRef(true);
  const booksControllerRef = useRef(null);
  const membersControllerRef = useRef(null);
  const borrowsControllerRef = useRef(null);
  const healthControllerRef = useRef(null);

  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState('');

  const [allBooks, setAllBooks] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [booksLoading, setBooksLoading] = useState(false);
  const [booksError, setBooksError] = useState('');

  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');

  const [borrows, setBorrows] = useState([]);
  const [borrowsLoading, setBorrowsLoading] = useState(false);
  const [borrowsError, setBorrowsError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [toast, setToast] = useState(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      booksControllerRef.current?.abort();
      membersControllerRef.current?.abort();
      borrowsControllerRef.current?.abort();
      healthControllerRef.current?.abort();
    };
  }, []);

  const showToast = useCallback((type, message) => {
    if (isMountedRef.current) {
      setToast({ type, message });
    }
  }, []);

  const dismissToast = useCallback(() => {
    if (isMountedRef.current) {
      setToast(null);
    }
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        setToast(null);
      }
    }, clientConfig.toastDurationMs);
    return () => clearTimeout(timer);
  }, [toast]);

  // Debounce search input before issuing a backend query.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
    }, clientConfig.searchDebounceMs);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadHealth = useCallback(async () => {
    healthControllerRef.current?.abort();
    const controller = new AbortController();
    healthControllerRef.current = controller;

    setHealthLoading(true);
    try {
      const data = await checkHealth({ signal: controller.signal });
      if (isMountedRef.current && !controller.signal.aborted) {
        setHealth(data);
        setHealthError('');
      }
    } catch (error) {
      if (isRequestCanceled(error)) return;
      if (isMountedRef.current && !controller.signal.aborted) {
        setHealth(null);
        setHealthError(error.message);
      }
    } finally {
      if (isMountedRef.current && !controller.signal.aborted) {
        setHealthLoading(false);
      }
    }
  }, []);

  const loadBooks = useCallback(async (search = '') => {
    booksControllerRef.current?.abort();
    const controller = new AbortController();
    booksControllerRef.current = controller;

    setBooksLoading(true);
    try {
      const result = await getBooks({ search, signal: controller.signal });
      if (!isMountedRef.current || controller.signal.aborted) return;

      const rows = Array.isArray(result?.data) ? result.data : [];
      setSearchResults(rows);
      if (!search.trim()) {
        setAllBooks(rows);
      }
      setBooksError('');
    } catch (error) {
      if (isRequestCanceled(error)) return;
      if (isMountedRef.current && !controller.signal.aborted) {
        setSearchResults([]);
        setBooksError(error.message);
      }
    } finally {
      if (isMountedRef.current && !controller.signal.aborted) {
        setBooksLoading(false);
      }
    }
  }, []);

  const loadMembers = useCallback(async () => {
    if (!canManageMembers) {
      membersControllerRef.current?.abort();
      setMembers([]);
      setMembersError('');
      setMembersLoading(false);
      return;
    }

    membersControllerRef.current?.abort();
    const controller = new AbortController();
    membersControllerRef.current = controller;

    setMembersLoading(true);
    try {
      const result = await getMembers({ signal: controller.signal });
      if (!isMountedRef.current || controller.signal.aborted) return;
      setMembers(Array.isArray(result?.data) ? result.data : []);
      setMembersError('');
    } catch (error) {
      if (isRequestCanceled(error)) return;
      if (isMountedRef.current && !controller.signal.aborted) {
        setMembers([]);
        setMembersError(error.message);
      }
    } finally {
      if (isMountedRef.current && !controller.signal.aborted) {
        setMembersLoading(false);
      }
    }
  }, [canManageMembers]);

  const loadBorrows = useCallback(async () => {
    if (!canManageMembers) {
      borrowsControllerRef.current?.abort();
      setBorrows([]);
      setBorrowsError('');
      setBorrowsLoading(false);
      return;
    }

    borrowsControllerRef.current?.abort();
    const controller = new AbortController();
    borrowsControllerRef.current = controller;

    setBorrowsLoading(true);
    try {
      const result = await getBorrows({ signal: controller.signal });
      if (!isMountedRef.current || controller.signal.aborted) return;
      setBorrows(Array.isArray(result?.data) ? result.data : []);
      setBorrowsError('');
    } catch (error) {
      if (isRequestCanceled(error)) return;
      if (isMountedRef.current && !controller.signal.aborted) {
        setBorrows([]);
        setBorrowsError(error.message);
      }
    } finally {
      if (isMountedRef.current && !controller.signal.aborted) {
        setBorrowsLoading(false);
      }
    }
  }, [canManageMembers]);

  // Reset and fetch when authentication state changes.
  useEffect(() => {
    if (!isAuthenticated) {
      booksControllerRef.current?.abort();
      membersControllerRef.current?.abort();
      borrowsControllerRef.current?.abort();
      healthControllerRef.current?.abort();
      setAllBooks([]);
      setSearchResults([]);
      setMembers([]);
      setBorrows([]);
      setBooksError('');
      setMembersError('');
      setBorrowsError('');
      setSearchInput('');
      setSearchQuery('');
      setCategoryFilter('all');
      return;
    }

    loadHealth();
    loadMembers();
    loadBorrows();
  }, [isAuthenticated, loadHealth, loadMembers, loadBorrows]);

  // Only re-fetch books from the backend when the debounced search query changes
  // (category filtering runs client-side with useMemo to avoid duplicate API calls).
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    loadBooks(searchQuery);
    return () => {
      booksControllerRef.current?.abort();
    };
  }, [isAuthenticated, searchQuery, loadBooks]);

  const categories = useMemo(
    () =>
      [...new Set(allBooks.map((book) => book.category?.trim()).filter(Boolean))].sort(),
    [allBooks]
  );

  const books = useMemo(() => {
    const source = searchQuery.trim() ? searchResults : allBooks;
    if (!categoryFilter || categoryFilter === 'all') {
      return source;
    }
    return source.filter((book) => book.category === categoryFilter);
  }, [allBooks, searchResults, searchQuery, categoryFilter]);

  const matchesActiveSearch = useCallback(
    (book) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        String(book.title || '').toLowerCase().includes(q) ||
        String(book.author || '').toLowerCase().includes(q)
      );
    },
    [searchQuery]
  );

  const addBook = useCallback(
    async (payload) => {
      const response = await createBook(payload);
      const created = response?.data;
      if (created && isMountedRef.current) {
        setAllBooks((prev) => [created, ...prev]);
        if (matchesActiveSearch(created)) {
          setSearchResults((prev) => [created, ...prev]);
        }
        showToast('success', `Added "${created.title}" to the catalog.`);
      }
      return created;
    },
    [matchesActiveSearch, showToast]
  );

  const editBook = useCallback(
    async (id, payload) => {
      const response = await updateBook(id, payload);
      const updated = response?.data;
      if (updated && isMountedRef.current) {
        setAllBooks((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
        setSearchResults((prev) => {
          const exists = prev.some((item) => item._id === updated._id);
          if (matchesActiveSearch(updated)) {
            return exists
              ? prev.map((item) => (item._id === updated._id ? updated : item))
              : [updated, ...prev];
          }
          return prev.filter((item) => item._id !== updated._id);
        });
        showToast('success', `Updated "${updated.title}".`);
      }
      return updated;
    },
    [matchesActiveSearch, showToast]
  );

  const removeBook = useCallback(
    async (book) => {
      await deleteBook(book._id);
      if (isMountedRef.current) {
        setAllBooks((prev) => prev.filter((item) => item._id !== book._id));
        setSearchResults((prev) => prev.filter((item) => item._id !== book._id));
        showToast('success', `Deleted "${book.title}".`);
      }
    },
    [showToast]
  );

  const addMember = useCallback(
    async (payload) => {
      const response = await createMember(payload);
      const created = response?.data;
      if (created && isMountedRef.current) {
        setMembers((prev) => [created, ...prev]);
        showToast('success', `Registered "${created.name}".`);
      }
      return created;
    },
    [showToast]
  );

  const toggleMemberActive = useCallback(
    async (member) => {
      const response = await updateMember(member._id, { isActive: !member.isActive });
      const updated = response?.data;
      if (updated && isMountedRef.current) {
        setMembers((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
        showToast(
          'success',
          `${updated.name} is now ${updated.isActive ? 'active' : 'inactive'}.`
        );
      }
      return updated;
    },
    [showToast]
  );

  const removeMember = useCallback(
    async (member) => {
      await deleteMember(member._id);
      if (isMountedRef.current) {
        setMembers((prev) => prev.filter((item) => item._id !== member._id));
        showToast('success', `Removed member "${member.name}".`);
      }
    },
    [showToast]
  );

  const activeBorrowsByBookId = useMemo(() => {
    const map = {};
    for (const record of borrows) {
      if (record.status !== 'borrowed') continue;
      const bookId = record.book?._id || record.book;
      const memberName = record.member?.name;
      if (!bookId || !memberName) continue;
      if (!map[bookId]) map[bookId] = [];
      map[bookId].push(memberName);
    }
    return map;
  }, [borrows]);

  const syncBookUpdate = useCallback((updatedBook) => {
    if (!updatedBook?._id || !isMountedRef.current) return;
    setAllBooks((prev) => prev.map((item) => (item._id === updatedBook._id ? updatedBook : item)));
    setSearchResults((prev) => prev.map((item) => (item._id === updatedBook._id ? updatedBook : item)));
  }, []);

  const issueBorrow = useCallback(
    async (payload) => {
      const response = await issueBookRequest(payload);
      const record = response?.data;
      const updatedBook = response?.book;
      if (isMountedRef.current) {
        if (record) setBorrows((prev) => [record, ...prev]);
        if (updatedBook) syncBookUpdate(updatedBook);
        showToast('success', response?.message || 'Book issued successfully.');
      }
      return record;
    },
    [syncBookUpdate, showToast]
  );

  const returnBorrow = useCallback(
    async (borrowId) => {
      const response = await returnBookRequest(borrowId);
      const record = response?.data;
      const updatedBook = response?.book;
      if (isMountedRef.current) {
        if (record) {
          setBorrows((prev) => prev.map((item) => (item._id === record._id ? record : item)));
        }
        if (updatedBook) syncBookUpdate(updatedBook);
        showToast('success', response?.message || 'Book marked as returned.');
      }
      return record;
    },
    [syncBookUpdate, showToast]
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([loadHealth(), loadBooks(searchQuery), loadMembers(), loadBorrows()]);
  }, [loadHealth, loadBooks, loadMembers, loadBorrows, searchQuery]);

  const isDbReady = Boolean(health?.database?.connected) && !booksError;
  const membersReady = canManageMembers && Boolean(health?.database?.connected) && !membersError;

  const value = useMemo(
    () => ({
      canEditBooks,
      canDelete,
      canManageMembers,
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
      searchQuery,
      categoryFilter,
      setCategoryFilter,
      categories,
      toast,
      showToast,
      dismissToast,
      isDbReady,
      membersReady,
      loadHealth,
      loadBooks,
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
    }),
    [
      canEditBooks,
      canDelete,
      canManageMembers,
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
      searchQuery,
      categoryFilter,
      categories,
      toast,
      showToast,
      dismissToast,
      isDbReady,
      membersReady,
      loadHealth,
      loadBooks,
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
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used inside a LibraryProvider.');
  }
  return context;
}

export default LibraryContext;
