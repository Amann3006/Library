import Book from '../models/Book.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/books
 * Returns all books, with optional ?search= (matches title or author).
 */
export const getBooks = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = {};

  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: pattern }, { author: pattern }];
  }

  // Return Mongoose documents (not .lean()) so virtuals like availabilityStatus are serialized.
  const books = await Book.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: books.length,
    data: books,
  });
});

/**
 * GET /api/books/:id
 * Returns a single book by its MongoDB ObjectId.
 */
export const getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);

  if (!book) {
    throw new AppError(`Book not found with ID "${req.params.id}".`, 404);
  }

  res.status(200).json({
    success: true,
    data: book,
  });
});

/**
 * POST /api/books
 * Adds a new book to the library catalog.
 */
export const createBook = asyncHandler(async (req, res) => {
  const book = await Book.create(req.body);

  res.status(201).json({
    success: true,
    message: 'Book added successfully.',
    data: book,
  });
});

/**
 * PUT /api/books/:id
 * Updates an existing book's details.
 */
export const updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);

  if (!book) {
    throw new AppError(`Book not found with ID "${req.params.id}".`, 404);
  }

  // Use .set() + .save() so cross-field validators (availableCopies <= totalCopies) run reliably.
  book.set(req.body);
  await book.save();

  res.status(200).json({
    success: true,
    message: 'Book updated successfully.',
    data: book,
  });
});

/**
 * DELETE /api/books/:id
 * Removes a book from the library catalog.
 */
export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findByIdAndDelete(req.params.id);

  if (!book) {
    throw new AppError(`Book not found with ID "${req.params.id}".`, 404);
  }

  res.status(200).json({
    success: true,
    message: 'Book deleted successfully.',
    data: { id: book._id },
  });
});
