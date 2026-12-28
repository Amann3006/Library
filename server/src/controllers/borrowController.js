import mongoose from 'mongoose';
import Book from '../models/Book.js';
import BorrowRecord, { BORROW_STATUSES } from '../models/BorrowRecord.js';
import Member from '../models/Member.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const BOOK_POPULATE_FIELDS = 'title author isbn category availableCopies totalCopies';
const MEMBER_POPULATE_FIELDS = 'name email membershipId membershipType isActive';

const populateBorrow = (query) =>
  query
    .populate('book', BOOK_POPULATE_FIELDS)
    .populate('member', MEMBER_POPULATE_FIELDS);

/**
 * GET /api/borrows
 * Lists borrowing & return history with populated Book and Member details.
 */
export const getBorrows = asyncHandler(async (req, res) => {
  const { status, bookId, memberId } = req.query;
  const filter = {};

  if (typeof status === 'string' && status.trim()) {
    const normalized = status.trim().toLowerCase();
    if (!BORROW_STATUSES.includes(normalized)) {
      throw new AppError(`Invalid status filter. Use one of: ${BORROW_STATUSES.join(', ')}.`, 400);
    }
    filter.status = normalized;
  }

  if (typeof bookId === 'string' && bookId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      throw new AppError(`Invalid bookId filter: "${bookId}".`, 400);
    }
    filter.book = bookId;
  }

  if (typeof memberId === 'string' && memberId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(memberId)) {
      throw new AppError(`Invalid memberId filter: "${memberId}".`, 400);
    }
    filter.member = memberId;
  }

  const borrows = await populateBorrow(BorrowRecord.find(filter).sort({ createdAt: -1 }));

  res.status(200).json({
    success: true,
    count: borrows.length,
    data: borrows,
  });
});

/**
 * POST /api/borrows
 * Issues a book copy to an active member atomically and returns the populated record + updated book.
 */
export const issueBook = asyncHandler(async (req, res) => {
  const { bookId, memberId, dueDate } = req.body;

  const [existingBook, existingMember] = await Promise.all([
    Book.findById(bookId),
    Member.findById(memberId),
  ]);

  if (!existingBook) {
    throw new AppError(`Book not found with ID "${bookId}".`, 404);
  }
  if (!existingMember) {
    throw new AppError(`Member not found with ID "${memberId}".`, 404);
  }
  if (!existingMember.isActive) {
    throw new AppError(
      `Member "${existingMember.name}" is inactive and cannot borrow books.`,
      403
    );
  }

  const duplicateActive = await BorrowRecord.findOne({
    book: bookId,
    member: memberId,
    status: 'borrowed',
  });
  if (duplicateActive) {
    throw new AppError(
      `"${existingMember.name}" already has an active borrow for "${existingBook.title}".`,
      409
    );
  }

  // Atomically decrement availableCopies only when at least 1 copy is available.
  const updatedBook = await Book.findOneAndUpdate(
    { _id: bookId, availableCopies: { $gt: 0 } },
    { $inc: { availableCopies: -1 } },
    { new: true }
  );

  if (!updatedBook) {
    throw new AppError(`No copies of "${existingBook.title}" are currently available.`, 409);
  }

  let record;
  try {
    record = await BorrowRecord.create({
      book: bookId,
      member: memberId,
      issueDate: new Date(),
      dueDate,
      status: 'borrowed',
    });
  } catch (error) {
    // Roll back copy decrement if BorrowRecord creation fails (e.g., concurrent duplicate).
    await Book.findByIdAndUpdate(bookId, { $inc: { availableCopies: 1 } }).catch(() => {});
    if (error.code === 11000) {
      throw new AppError(
        `"${existingMember.name}" already has an active borrow for "${existingBook.title}".`,
        409
      );
    }
    throw error;
  }

  const populated = await populateBorrow(BorrowRecord.findById(record._id));

  res.status(201).json({
    success: true,
    message: `Issued "${updatedBook.title}" to ${existingMember.name}.`,
    data: populated,
    book: updatedBook,
  });
});

/**
 * PATCH /api/borrows/:id/return
 * Marks an active borrow as returned and restores 1 available copy on the book.
 */
export const returnBook = asyncHandler(async (req, res) => {
  const record = await BorrowRecord.findById(req.params.id);

  if (!record) {
    throw new AppError(`Borrow record not found with ID "${req.params.id}".`, 404);
  }

  if (record.status === 'returned') {
    throw new AppError('This book has already been returned.', 409);
  }

  record.status = 'returned';
  record.returnDate = new Date();
  await record.save();

  const book = await Book.findById(record.book);
  let updatedBook = null;
  if (book) {
    const cap = typeof book.totalCopies === 'number' ? book.totalCopies : book.availableCopies + 1;
    book.availableCopies = Math.min(cap, book.availableCopies + 1);
    await book.save();
    updatedBook = book;
  }

  const populated = await populateBorrow(BorrowRecord.findById(record._id));

  res.status(200).json({
    success: true,
    message: updatedBook
      ? `Returned "${updatedBook.title}".`
      : 'Borrow record marked as returned.',
    data: populated,
    book: updatedBook,
  });
});
