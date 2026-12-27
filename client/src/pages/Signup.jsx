import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

export default function Signup({ onSwitchToLogin }) {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (name.trim().length > 120) {
      setError('Name cannot exceed 120 characters.');
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim().toLowerCase())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!STRONG_PASSWORD_PATTERN.test(password)) {
      setError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
    } catch (err) {
      setError(err.message || 'Could not create your account. Please try again.');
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

        <h1 className="m-0 font-serif text-2xl font-bold text-ink">Create account</h1>
        <p className="mt-1 mb-5 text-sm text-ink-muted">
          New accounts start with the <strong>member</strong> role.
        </p>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="signup-name" className="text-sm font-semibold text-ink">
              Full name
            </label>
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Asha Verma"
              className="min-h-11 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="signup-email" className="text-sm font-semibold text-ink">
              Email address
            </label>
            <input
              id="signup-email"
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
            <label htmlFor="signup-password" className="text-sm font-semibold text-ink">
              Password
            </label>
            <span id="signup-password-hint" className="text-xs text-ink-muted">
              At least 8 characters with both a letter and a number.
            </span>
            <input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="signup-password-hint"
              placeholder="Create a strong password"
              className="min-h-11 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 w-full rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 mb-0 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-semibold text-forest underline-offset-2 hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
