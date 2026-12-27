import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';
import Login from '../pages/Login.jsx';
import Signup from '../pages/Signup.jsx';

vi.mock('../services/authService.js', () => ({
  getCurrentUser: vi.fn(),
  loginRequest: vi.fn(),
  signupRequest: vi.fn(),
  logoutRequest: vi.fn(),
}));

import {
  getCurrentUser,
  loginRequest,
  logoutRequest,
  signupRequest,
} from '../services/authService.js';

function StatusConsumer() {
  const { user, logout } = useAuth();
  return (
    <div>
      <span>Signed in as {user?.name} ({user?.role})</span>
      <button type="button" onClick={logout}>Sign out</button>
    </div>
  );
}

describe('Day 7 Frontend AuthContext, ProtectedRoute & Forms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows fallback Login when /api/auth/me returns unauthenticated (401)', async () => {
    getCurrentUser.mockRejectedValueOnce(new Error('Authentication required.'));

    render(
      <AuthProvider>
        <ProtectedRoute fallback={<Login onSwitchToSignup={vi.fn()} />}>
          <StatusConsumer />
        </ProtectedRoute>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    });
    expect(screen.queryByText(/Signed in as/i)).not.toBeInTheDocument();
  });

  it('restores active session via /api/auth/me, renders protected content, and clears user on logout', async () => {
    const user = userEvent.setup();
    getCurrentUser.mockResolvedValueOnce({
      data: { user: { _id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'admin' } },
    });
    logoutRequest.mockResolvedValueOnce({ success: true });

    render(
      <AuthProvider>
        <ProtectedRoute fallback={<div>Please sign in</div>}>
          <StatusConsumer />
        </ProtectedRoute>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Signed in as Asha (admin)')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => {
      expect(screen.getByText('Please sign in')).toBeInTheDocument();
    });
    expect(logoutRequest).toHaveBeenCalledTimes(1);
  });

  it('validates Login and Signup forms and signs in successfully', async () => {
    const user = userEvent.setup();
    getCurrentUser.mockRejectedValueOnce(new Error('Not logged in'));
    loginRequest.mockResolvedValueOnce({
      data: { user: { _id: 'u2', name: 'Rohan', email: 'rohan@example.com', role: 'member' } },
    });

    render(
      <AuthProvider>
        <ProtectedRoute fallback={<Login onSwitchToSignup={vi.fn()} />}>
          <StatusConsumer />
        </ProtectedRoute>
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email address/i), 'rohan@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(screen.getByText('Signed in as Rohan (member)')).toBeInTheDocument();
    });
  });

  it('validates weak passwords on Signup and enforces allowedRoles in ProtectedRoute', async () => {
    const user = userEvent.setup();
    getCurrentUser.mockResolvedValueOnce({
      data: { user: { _id: 'u3', name: 'Member User', email: 'm@example.com', role: 'member' } },
    });

    render(
      <AuthProvider>
        <ProtectedRoute allowedRoles={['admin', 'librarian']}>
          <div>Secret Admin Area</div>
        </ProtectedRoute>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    });

    signupRequest.mockClear();
    render(
      <AuthProvider>
        <Signup onSwitchToLogin={vi.fn()} />
      </AuthProvider>
    );
    await user.type(screen.getByLabelText(/Full name/i), 'Test User');
    await user.type(screen.getByLabelText(/Email address/i), 'new@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'weak');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(signupRequest).not.toHaveBeenCalled();
  });
});
