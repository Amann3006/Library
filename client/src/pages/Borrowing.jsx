import { useMemo, useState } from 'react';
import Loading from '../components/Loading.jsx';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
};

const getDefaultDueDate = () => {
  const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
};

export default function Borrowing({
  books = [],
  members = [],
  borrows = [],
  loading = false,
  error = '',
  submitting = false,
  returningId = null,
  onIssueBook,
  onReturnBook,
  onRetry,
}) {
  const [bookId, setBookId] = useState('');
  const [memberId, setMemberId] = useState('');
  const [dueDate, setDueDate] = useState(getDefaultDueDate);
  const [statusFilter, setStatusFilter] = useState('all');
  const [formError, setFormError] = useState('');

  const activeMembers = useMemo(
    () => members.filter((member) => member.isActive),
    [members]
  );

  const filteredBorrows = useMemo(() => {
    if (statusFilter === 'all') return borrows;
    return borrows.filter((record) => record.status === statusFilter);
  }, [borrows, statusFilter]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!bookId) {
      setFormError('Select a book to issue.');
      return;
    }
    if (!memberId) {
      setFormError('Select an active member.');
      return;
    }
    if (!dueDate) {
      setFormError('Choose a due date.');
      return;
    }

    const ok = await onIssueBook?.({
      bookId,
      memberId,
      dueDate: new Date(`${dueDate}T23:59:59`).toISOString(),
    });

    if (ok) {
      setBookId('');
      setMemberId('');
      setDueDate(getDefaultDueDate());
    }
  };

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="issue-book-heading"
        className="rounded-xl border border-hairline bg-surface p-5 shadow-xs"
      >
        <h2 id="issue-book-heading" className="m-0 text-base font-semibold text-ink">
          Issue Book
        </h2>
        <p className="mt-0.5 mb-4 text-xs text-ink-muted">
          Atomically creates a <code className="rounded bg-subtle px-1 py-0.5 font-mono">BorrowRecord</code> and decrements available copies via <code className="rounded bg-subtle px-1 py-0.5 font-mono">POST /api/borrows</code>.
        </p>

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="borrow-book" className="text-xs font-semibold text-ink">
              Book *
            </label>
            <select
              id="borrow-book"
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              className="min-h-10 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <option value="">Select a book…</option>
              {books.map((book) => {
                const out = (Number(book.availableCopies) || 0) <= 0;
                return (
                  <option key={book._id} value={book._id} disabled={out}>
                    {book.title} ({book.availableCopies} available){out ? ' — Out of stock' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="borrow-member" className="text-xs font-semibold text-ink">
              Member *
            </label>
            <select
              id="borrow-member"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="min-h-10 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <option value="">Select an active member…</option>
              {activeMembers.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name} ({member.membershipId || member.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="borrow-due-date" className="text-xs font-semibold text-ink">
              Due Date *
            </label>
            <input
              id="borrow-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="min-h-10 rounded-lg border border-hairline-strong bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 w-full rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition hover:bg-forest-dark disabled:opacity-60"
            >
              {submitting ? 'Issuing…' : 'Issue Book'}
            </button>
          </div>
        </form>

        {formError && (
          <p role="alert" className="mt-2.5 mb-0 text-xs font-medium text-red-700">
            {formError}
          </p>
        )}
      </section>

      <section
        aria-labelledby="borrow-history-heading"
        className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
          <div>
            <h2 id="borrow-history-heading" className="m-0 text-base font-semibold text-ink">
              Borrowing &amp; Return History ({filteredBorrows.length})
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-ink-muted">
              Populated with live <code className="rounded bg-subtle px-1 py-0.5 font-mono">Book</code> and <code className="rounded bg-subtle px-1 py-0.5 font-mono">Member</code> references via Mongoose <code className="rounded bg-subtle px-1 py-0.5 font-mono">populate()</code>.
            </p>
          </div>

          <div role="group" aria-label="Filter borrowing history" className="inline-flex rounded-lg border border-hairline-strong bg-subtle p-0.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'borrowed', label: 'Borrowed' },
              { id: 'returned', label: 'Returned' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  statusFilter === tab.id
                    ? 'bg-surface text-forest shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Loading title="Loading borrowing records…" description="Fetching populated history from /api/borrows." />
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <p className="m-0 text-sm font-semibold text-red-800">Could not load borrowing history</p>
            <p className="m-0 text-xs text-ink-muted">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink"
            >
              Retry
            </button>
          </div>
        ) : filteredBorrows.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="m-0 text-sm font-semibold text-ink">No borrowing records yet</p>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Issue a book above to start tracking borrowing and return history.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-hairline bg-subtle text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">Book</th>
                  <th scope="col" className="px-4 py-3">Member</th>
                  <th scope="col" className="px-4 py-3">Issued</th>
                  <th scope="col" className="px-4 py-3">Due</th>
                  <th scope="col" className="px-4 py-3">Returned</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBorrows.map((record) => {
                  const statusLabel =
                    record.displayStatus || (record.status === 'returned' ? 'Returned' : 'Borrowed');
                  const badgeClass =
                    statusLabel === 'Returned'
                      ? 'bg-emerald-100 text-emerald-800'
                      : statusLabel === 'Overdue'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800';

                  return (
                    <tr key={record._id} className="border-b border-hairline hover:bg-subtle/60">
                      <th scope="row" className="px-4 py-3 text-sm font-semibold text-ink">
                        <div>{record.book?.title || 'Deleted Book'}</div>
                        <span className="font-mono text-[11px] font-normal text-ink-muted">
                          {record.book?.isbn || '—'}
                        </span>
                      </th>
                      <td className="px-4 py-3 text-sm text-ink">
                        <div>{record.member?.name || 'Deleted Member'}</div>
                        <span className="font-mono text-[11px] text-ink-muted">
                          {record.member?.membershipId || record.member?.email || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-ink-muted">
                        {formatDate(record.issueDate)}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-ink-muted">
                        {formatDate(record.dueDate)}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-ink-muted">
                        {formatDate(record.returnDate)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {record.status === 'borrowed' ? (
                          <button
                            type="button"
                            disabled={returningId === record._id}
                            onClick={() => onReturnBook?.(record._id)}
                            className="rounded-md bg-forest-tint px-3 py-1.5 text-xs font-semibold text-forest transition hover:bg-forest hover:text-white disabled:opacity-60"
                          >
                            {returningId === record._id ? 'Returning…' : 'Mark Returned'}
                          </button>
                        ) : (
                          <span className="text-xs text-ink-muted">Completed</span>
                        )}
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
