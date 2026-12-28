import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, httpClient, isRequestCanceled, normalizeAxiosError } from '../api/http.js';
import { buildClientConfig } from '../config/env.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LibraryProvider, useLibrary } from '../context/LibraryContext.jsx';

vi.mock('../services/authService.js', () => ({
  getCurrentUser: vi.fn(),
  loginRequest: vi.fn(),
  logoutRequest: vi.fn(),
  signupRequest: vi.fn(),
}));

vi.mock('../services/bookService.js', () => ({
  checkHealth: vi.fn(),
  getBooks: vi.fn(),
  createBook: vi.fn(),
  updateBook: vi.fn(),
  deleteBook: vi.fn(),
}));

vi.mock('../services/memberService.js', () => ({
  getMembers: vi.fn(),
  createMember: vi.fn(),
  updateMember: vi.fn(),
  deleteMember: vi.fn(),
}));

vi.mock('../services/borrowService.js', () => ({
  getBorrows: vi.fn(),
  issueBookRequest: vi.fn(),
  returnBookRequest: vi.fn(),
}));

import { getCurrentUser } from '../services/authService.js';
import {
  checkHealth,
  createBook,
  deleteBook,
  getBooks,
  updateBook,
} from '../services/bookService.js';
import { getMembers } from '../services/memberService.js';
import { getBorrows } from '../services/borrowService.js';

const SAMPLE_BOOKS = [
  {
    _id: 'b1',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    category: 'Computer Science',
    totalCopies: 5,
    availableCopies: 4,
    availabilityStatus: 'Partially Available',
  },
  {
    _id: 'b2',
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '9780735211292',
    category: 'Non-Fiction',
    totalCopies: 3,
    availableCopies: 3,
    availabilityStatus: 'Available',
  },
];

function SyncHarness() {
  const {
    books,
    booksLoading,
    booksError,
    categoryFilter,
    setCategoryFilter,
    addBook,
    editBook,
    removeBook,
  } = useLibrary();

  return (
    <div>
      {booksLoading && <span>Loading books</span>}
      {booksError && <span role="alert">{booksError}</span>}
      <span data-testid="count">{books.length}</span>
      <span data-testid="category">{categoryFilter}</span>
      <ul>
        {books.map((book) => (
          <li key={book._id}>
            {book.title} ({book.availableCopies})
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setCategoryFilter('Non-Fiction')}>
        Filter Non-Fiction
      </button>
      <button
        type="button"
        onClick={() =>
          addBook({
            title: 'Refactoring',
            author: 'Martin Fowler',
            isbn: '9780201485677',
            category: 'Computer Science',
            totalCopies: 2,
            availableCopies: 2,
          })
        }
      >
        Add Refactoring
      </button>
      <button
        type="button"
        onClick={() => editBook('b1', { availableCopies: 1 })}
      >
        Edit Clean Code
      </button>
      <button type="button" onClick={() => removeBook(SAMPLE_BOOKS[1])}>
        Delete Atomic Habits
      </button>
    </div>
  );
}

const renderWithProviders = () =>
  render(
    <AuthProvider>
      <LibraryProvider>
        <SyncHarness />
      </LibraryProvider>
    </AuthProvider>
  );

describe('Day 7: Centralized Config, Axios Client & LibraryContext Sync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentUser.mockResolvedValue({
      data: { user: { _id: 'u1', name: 'Admin', email: 'a@example.com', role: 'admin' } },
    });
    checkHealth.mockResolvedValue({
      success: true,
      status: 'ok',
      database: { connected: true, state: 'connected' },
    });
    getMembers.mockResolvedValue({ success: true, data: [] });
    getBorrows.mockResolvedValue({ success: true, data: [] });
  });

  it('builds client config from Vite env vars with safe defaults for missing/invalid values', () => {
    expect(buildClientConfig({})).toEqual({
      apiBaseUrl: '/api',
      apiTimeoutMs: 10000,
      searchDebounceMs: 250,
      toastDurationMs: 4000,
    });

    expect(
      buildClientConfig({
        VITE_API_BASE_URL: ' https://api.example.com/v1/// ',
        VITE_API_TIMEOUT_MS: '-50',
        VITE_SEARCH_DEBOUNCE_MS: 'abc',
        VITE_TOAST_DURATION_MS: '2500',
      })
    ).toEqual({
      apiBaseUrl: 'https://api.example.com/v1',
      apiTimeoutMs: 10000,
      searchDebounceMs: 250,
      toastDurationMs: 2500,
    });
  });

  it('configures shared Axios instance with credentials and normalizes errors', () => {
    expect(httpClient.defaults.withCredentials).toBe(true);
    expect(httpClient.defaults.baseURL).toBe('/api');

    const canceled = normalizeAxiosError(new axios.CanceledError('aborted'));
    expect(canceled).toBeInstanceOf(ApiError);
    expect(isRequestCanceled(canceled)).toBe(true);

    const timeout = normalizeAxiosError({ code: 'ECONNABORTED' });
    expect(timeout.status).toBe(408);

    const offline = normalizeAxiosError({ message: 'Network Error' });
    expect(offline.status).toBe(0);
    expect(offline.message).toMatch(/Unable to reach the API server/i);

    const serverErr = normalizeAxiosError({
      response: {
        status: 409,
        data: { message: 'Duplicate ISBN', details: [{ field: 'isbn', message: 'Exists' }] },
      },
    });
    expect(serverErr.status).toBe(409);
    expect(serverErr.message).toBe('Duplicate ISBN');
    expect(serverErr.details).toHaveLength(1);
  });

  it('fetches on mount, filters categories without duplicate API calls, and syncs add/edit/delete state', async () => {
    const user = userEvent.setup();
    getBooks.mockResolvedValue({ success: true, data: SAMPLE_BOOKS });
    createBook.mockResolvedValue({
      success: true,
      data: {
        _id: 'b3',
        title: 'Refactoring',
        author: 'Martin Fowler',
        isbn: '9780201485677',
        category: 'Computer Science',
        totalCopies: 2,
        availableCopies: 2,
      },
    });
    updateBook.mockResolvedValue({
      success: true,
      data: { ...SAMPLE_BOOKS[0], availableCopies: 1 },
    });
    deleteBook.mockResolvedValue({ success: true, data: { id: 'b2' } });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('2');
    });
    expect(getBooks).toHaveBeenCalledTimes(1);

    // Changing category filters client-side with zero extra API requests
    await user.click(screen.getByRole('button', { name: 'Filter Non-Fiction' }));
    expect(screen.getByTestId('count')).toHaveTextContent('1');
    expect(screen.getByRole('listitem')).toHaveTextContent('Atomic Habits (3)');
    expect(getBooks).toHaveBeenCalledTimes(1);

    // Delete syncs immediately from server response
    await user.click(screen.getByRole('button', { name: 'Delete Atomic Habits' }));
    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('0');
    });

    // Reset filter by inspecting add & edit on a fresh mount without extra fetches
    await act(async () => {
      await user.click(screen.getByRole('button', { name: 'Add Refactoring' }));
      await user.click(screen.getByRole('button', { name: 'Edit Clean Code' }));
    });
    expect(createBook).toHaveBeenCalledTimes(1);
    expect(updateBook).toHaveBeenCalledTimes(1);
    expect(getBooks).toHaveBeenCalledTimes(1);
  });

  it('aborts in-flight book fetch on unmount and surfaces backend downtime errors', async () => {
    let capturedSignal;
    getBooks.mockImplementationOnce(({ signal }) => {
      capturedSignal = signal;
      return new Promise(() => {}); // Never resolves before unmount
    });

    const { unmount } = renderWithProviders();
    await waitFor(() => {
      expect(capturedSignal).toBeDefined();
    });
    expect(capturedSignal.aborted).toBe(false);
    unmount();
    expect(capturedSignal.aborted).toBe(true);

    // Server downtime / failed request shows clean error alert
    getBooks.mockRejectedValueOnce(new ApiError('Unable to reach the API server.', 0));
    renderWithProviders();
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unable to reach the API server/i);
    });
  });
});
