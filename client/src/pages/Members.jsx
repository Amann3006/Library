import { useState } from 'react';
import Loading from '../components/Loading.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Members({
  members = [],
  loading = false,
  error = '',
  submitting = false,
  onAddMember,
  onToggleActive,
  onDeleteMember,
  onRetry,
  canDelete = true,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [membershipType, setMembershipType] = useState('regular');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (name.trim().length < 2) {
      setFormError('Enter a member name (at least 2 characters).');
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim().toLowerCase())) {
      setFormError('Enter a valid email address.');
      return;
    }

    const ok = await onAddMember?.({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      membershipType,
      isActive: true,
    });

    if (ok) {
      setName('');
      setEmail('');
      setPhone('');
      setMembershipType('regular');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-hairline bg-surface p-5 shadow-xs" aria-labelledby="register-member-heading">
        <h2 id="register-member-heading" className="m-0 text-base font-semibold text-ink">
          Register Member
        </h2>
        <p className="mt-0.5 mb-4 text-xs text-ink-muted">
          Persists directly to MongoDB via <code className="rounded bg-subtle px-1 py-0.5 font-mono">POST /api/members</code>.
        </p>

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-1">
            <label htmlFor="member-name" className="text-xs font-semibold text-ink">Name *</label>
            <input
              id="member-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Asha Verma"
              className="min-h-10 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="member-email" className="text-xs font-semibold text-ink">Email *</label>
            <input
              id="member-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="asha@example.com"
              className="min-h-10 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="member-phone" className="text-xs font-semibold text-ink">Phone</label>
            <input
              id="member-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Optional"
              className="min-h-10 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="member-type" className="text-xs font-semibold text-ink">Tier</label>
            <select
              id="member-type"
              value={membershipType}
              onChange={(e) => setMembershipType(e.target.value)}
              className="min-h-10 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <option value="student">Student</option>
              <option value="regular">Regular</option>
              <option value="premium">Premium</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 w-full rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition hover:bg-forest-dark disabled:opacity-60"
            >
              {submitting ? 'Saving…' : '+ Add Member'}
            </button>
          </div>
        </form>

        {formError && (
          <p role="alert" className="mt-2.5 mb-0 text-xs font-medium text-red-700">
            {formError}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-xs" aria-labelledby="members-list-heading">
        <div className="border-b border-hairline px-5 py-4">
          <h2 id="members-list-heading" className="m-0 text-base font-semibold text-ink">
            Registered Members ({members.length})
          </h2>
          <p className="mt-0.5 mb-0 text-xs text-ink-muted">
            Displays the live <code className="rounded bg-subtle px-1 py-0.5 font-mono">membershipStatus</code> virtual property from Mongoose.
          </p>
        </div>

        {loading ? (
          <Loading title="Loading members…" description="Fetching /api/members through the Vite proxy." />
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <p className="m-0 text-sm font-semibold text-red-800">Could not load members</p>
            <p className="m-0 text-xs text-ink-muted">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink"
            >
              Retry
            </button>
          </div>
        ) : members.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="m-0 text-sm font-semibold text-ink">No members registered yet</p>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Use the form above to register the first library member.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-hairline bg-subtle text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">Name</th>
                  <th scope="col" className="px-4 py-3">Member ID</th>
                  <th scope="col" className="px-4 py-3">Email</th>
                  <th scope="col" className="px-4 py-3">Phone</th>
                  <th scope="col" className="px-4 py-3">Tier</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const statusText =
                    member.membershipStatus || (member.isActive ? 'Active Member' : 'Inactive Member');
                  return (
                    <tr key={member._id} className="border-b border-hairline hover:bg-subtle/60">
                      <th scope="row" className="px-4 py-3 text-sm font-semibold text-ink">
                        {member.name}
                      </th>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-ink-muted">
                        {member.membershipId || '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-ink-muted">{member.email}</td>
                      <td className="px-4 py-3 text-xs text-ink-muted">{member.phone || '—'}</td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded-full bg-forest-tint px-2.5 py-0.5 text-xs font-medium capitalize text-forest">
                          {member.membershipType}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            member.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-zinc-200 text-zinc-700'
                          }`}
                        >
                          {statusText}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleActive?.(member)}
                            className="rounded-md px-2.5 py-1.5 text-xs font-medium text-forest transition hover:bg-forest-tint"
                          >
                            {member.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMember?.(member)}
                              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
