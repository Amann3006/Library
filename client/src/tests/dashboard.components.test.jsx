import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import BookCard from '../components/BookCard.jsx';
import BookForm from '../components/BookForm.jsx';
import BookTable from '../components/BookTable.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Dashboard from '../pages/Dashboard.jsx';

const SAMPLE_BOOKS = [
  {
    _id: 'b1',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    category: 'Computer Science',
    totalCopies: 5,
    availableCopies: 3,
    publishedYear: 2008,
    availabilityStatus: 'Partially Available',
  },
  {
    _id: 'b2',
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '9780735211292',
    category: 'Non-Fiction',
    totalCopies: 4,
    availableCopies: 0,
    publishedYear: 2018,
    availabilityStatus: 'Out of Stock',
  },
];

describe('Dashboard & Modular Components', () => {
  it('renders Dashboard with live statistics (total, available, issued, members)', () => {
    render(
      <Dashboard
        books={SAMPLE_BOOKS}
        allBooks={SAMPLE_BOOKS}
        membersCount={12}
        isDbReady={true}
        membersReady={true}
        loading={false}
        error=""
        searchValue=""
        categoryValue="all"
        categories={['Computer Science', 'Non-Fiction']}
        onSearchChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onEditBook={vi.fn()}
        onDeleteBook={vi.fn()}
        onAddBook={vi.fn()}
        onRetry={vi.fn()}
        onViewAllBooks={vi.fn()}
      />
    );

    expect(screen.getByText('Total Books')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument(); // 2 titles
    expect(screen.getByText('Available Copies')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument(); // 3 + 0
    expect(screen.getByText('Issued Books')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument(); // (5-3) + (4-0)
    expect(screen.getByText('Registered Members')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('BookTable displays books and fires delete callback', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();

    render(
      <BookTable
        books={SAMPLE_BOOKS}
        loading={false}
        error=""
        viewMode="table"
        onEdit={vi.fn()}
        onDelete={onDelete}
      />
    );

    expect(screen.getAllByText('Clean Code').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Atomic Habits').length).toBeGreaterThan(0);

    const deleteButtons = screen.getAllByRole('button', { name: /Delete Clean Code/i });
    await user.click(deleteButtons[0]);
    expect(onDelete).toHaveBeenCalledWith(SAMPLE_BOOKS[0]);
  });

  it('BookTable displays an empty state when there are no books', () => {
    render(<BookTable books={[]} loading={false} error="" onAddFirst={vi.fn()} />);
    expect(screen.getByText('No books in the catalog yet')).toBeInTheDocument();
  });

  it('BookCard displays received props including virtual availabilityStatus', () => {
    render(
      <BookCard
        book={SAMPLE_BOOKS[0]}
        variant="card"
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText('Clean Code')).toBeInTheDocument();
    expect(screen.getByText('Robert C. Martin')).toBeInTheDocument();
    expect(screen.getByText('Partially Available')).toBeInTheDocument();
    expect(screen.getByText('3 / 5')).toBeInTheDocument();
  });

  it('SearchBar forwards search text and category changes to parent callbacks', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onCategoryChange = vi.fn();

    render(
      <SearchBar
        searchValue=""
        categoryValue="all"
        categories={['Computer Science', 'Non-Fiction']}
        onSearchChange={onSearchChange}
        onCategoryChange={onCategoryChange}
      />
    );

    await user.type(screen.getByPlaceholderText(/Search title or author/i), 'C');
    expect(onSearchChange).toHaveBeenCalledWith('C');

    await user.selectOptions(screen.getByLabelText(/Filter by category/i), 'Non-Fiction');
    expect(onCategoryChange).toHaveBeenCalledWith('Non-Fiction');
  });

  it('BookForm displays validation messages when submitted empty and blocks onSubmit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<BookForm isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Add Book' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a book title.')).toBeInTheDocument();
    expect(screen.getByText('Enter the author name.')).toBeInTheDocument();
    expect(screen.getByText('Enter an ISBN-10 or ISBN-13.')).toBeInTheDocument();
    expect(screen.getByText(/Enter a category/i)).toBeInTheDocument();
  });
});
