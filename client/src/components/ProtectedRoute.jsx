import Loading from './Loading.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, fallback = null, allowedRoles = null }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-parchment px-4">
        <div className="rounded-xl border border-hairline bg-surface px-8 py-6 shadow-xs">
          <Loading
            title="Checking session…"
            description="Verifying your HTTP-only authentication cookie."
          />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return fallback;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
        <h2 className="m-0 font-serif text-xl font-bold text-red-900">Access Restricted</h2>
        <p className="mt-2 mb-0 text-sm text-red-800">
          Your role (<strong className="capitalize">{user.role}</strong>) does not have permission to view this section.
        </p>
      </div>
    );
  }

  return children;
}
