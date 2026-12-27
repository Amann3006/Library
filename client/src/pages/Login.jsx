import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Login({ onSwitchToSignup }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!EMAIL_PATTERN.test(email.trim().toLowerCase())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim().toLowerCase(), password });
    } catch (err) {
      setError(err.message || 'Could not sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-parchment px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div
            className="grid h-10 w-10 place-items-center rounded-lg bg-forest font-serif text-xl font-bold text-white"
            aria-hidden="true"
          >
            L
          </div>
          <div>
            <p className="m-0 font-serif text-lg leading-tight font-bold text-ink">LibraryMS</p>
            <p className="m-0 text-xs text-ink-muted">Secure Catalog Console</p>
          </div>
        </div>

        <h1 className="m-0 font-serif text-2xl font-bold text-ink">Sign in</h1>
        <p className="mt-1 mb-5 text-sm text-ink-muted">
          Your session is stored in a secure HTTP-only cookie.
        </p>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="login-email" className="text-sm font-semibold text-ink">
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-11 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="login-password" className="text-sm font-semibold text-ink">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="min-h-11 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 w-full rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-5 mb-0 text-center text-sm text-ink-muted">
          New to LibraryMS?{' '}
          <button
            type="button"
            onClick={onSwitchToSignup}
            className="font-semibold text-forest underline-offset-2 hover:underline"
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}
