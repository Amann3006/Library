import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import BookCard from '../components/BookCard.jsx';
import Borrowing from '../pages/Borrowing.jsx';

const BOOKS = [
  { _id: 'b1', title: 'Clean Code', isbn: '9780132350884', availableCopies: 2, totalCopies: 2 },
  { _id: 'b2', title: 'Atomic Habits', isbn: '9780735211292', availableCopies: 0, totalCopies: 1 },
];

const MEMBERS = [
  { _id: 'm1', name: 'Asha Verma', membershipId: 'MEM-2026-AA11BB', email: 'asha@example.com', isActive: true },
  { _id: 'm2', name: 'Inactive Member', membershipId: 'MEM-2026-CC22DD', email: 'off@example.com', isActive: false },
];

const BORROWS = [
  {
    _id: 'br1',
    book: BOOKS[0],
    member: MEMBERS[0],
    issueDate: '2026-12-20T00:00:00.000Z',
    dueDate: '2027-01-03T00:00:00.000Z',
    returnDate: null,
    status: 'borrowed',
    displayStatus: 'Borrowed',
  },
];

describe('Day 8: Borrowing Page & Active Borrowers on BookCard', () => {
  it('renders populated history, disables out-of-stock books, excludes inactive members, and fires callbacks', async () => {
    const user = userEvent.setup();
    const onIssueBook = vi.fn().mockResolvedValue(true);
    const onReturnBook = vi.fn();

    render(
      <Borrowing
        books={BOOKS}
        members={MEMBERS}
        borrows={BORROWS}
        loading={false}
        error=""
        onIssueBook={onIssueBook}
        onReturnBook={onReturnBook}
      />
    );

    // Out-of-stock option is disabled
    expect(screen.getByRole('option', { name: /Atomic Habits/i })).toBeDisabled();
    // Inactive member excluded from dropdown
    expect(screen.queryByRole('option', { name: /Inactive Member/i })).not.toBeInTheDocument();

    // Populated history row renders book & member details
    expect(screen.getByText('9780132350884')).toBeInTheDocument();
    expect(screen.getByText('MEM-2026-AA11BB')).toBeInTheDocument();

    // Return button fires callback
    await user.click(screen.getByRole('button', { name: 'Mark Returned' }));
    expect(onReturnBook).toHaveBeenCalledWith('br1');

    // Issue form submits valid selection
    await user.selectOptions(screen.getByLabelText(/^Book/i), 'b1');
    await user.selectOptions(screen.getByLabelText(/^Member/i), 'm1');
    await user.click(screen.getByRole('button', { name: 'Issue Book' }));
    expect(onIssueBook).toHaveBeenCalledWith(
      expect.objectContaining({ bookId: 'b1', memberId: 'm1' })
    );
  });

  it('displays active borrower names on BookCard', () => {
    render(
      <BookCard
        book={{ ...BOOKS[0], author: 'Robert C. Martin', category: 'CS' }}
        activeBorrowers={['Asha Verma']}
        variant="card"
      />
    );
    expect(screen.getByText('Borrowed by')).toBeInTheDocument();
    expect(screen.getByText('Asha Verma')).toBeInTheDocument();
  });
});
