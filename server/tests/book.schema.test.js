import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Book from '../src/models/Book.js';
import { clearTestCollections, connectTestDB, teardownTestDB } from './helpers/testDb.js';

const validBookData = (overrides = {}) => ({
  title: 'Designing Data-Intensive Applications',
  author: 'Martin Kleppmann',
  isbn: '978-1-44-937332-0',
  category: 'Systems Design',
  totalCopies: 5,
  availableCopies: 5,
  publishedYear: 2017,
  ...overrides,
});

describe('Book Mongoose Schema', () => {
  beforeAll(async () => {
    await connectTestDB();
    await Book.init();
  });

  beforeEach(async () => {
    await clearTestCollections();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  describe('Valid records, timestamps, virtuals, and instance methods', () => {
    it('creates a valid book, trims strings, normalizes ISBN, and adds timestamps', async () => {
      const book = await Book.create(
        validBookData({
          title: '  Clean Code  ',
          author: '  Robert C. Martin  ',
          isbn: '978-0-13-235088-4',
          category: '  Computer Science  ',
        })
      );

      expect(book.title).toBe('Clean Code');
      expect(book.author).toBe('Robert C. Martin');
      expect(book.isbn).toBe('9780132350884');
      expect(book.category).toBe('Computer Science');
      expect(book.createdAt).toBeInstanceOf(Date);
      expect(book.updatedAt).toBeInstanceOf(Date);
    });

    it('computes availabilityStatus virtual and serializes it to JSON/Object without persisting it', async () => {
      const full = await Book.create(validBookData({ totalCopies: 4, availableCopies: 4 }));
      expect(full.availabilityStatus).toBe('Available');
      expect(full.hasAvailableCopies()).toBe(true);
      expect(full.toJSON().availabilityStatus).toBe('Available');
      expect(full.toObject().availabilityStatus).toBe('Available');

      const partial = await Book.create(
        validBookData({ isbn: '9780135957059', totalCopies: 4, availableCopies: 2 })
      );
      expect(partial.availabilityStatus).toBe('Partially Available');
      expect(partial.hasAvailableCopies()).toBe(true);

      const empty = await Book.create(
        validBookData({ isbn: '9780201616224', totalCopies: 4, availableCopies: 0 })
      );
      expect(empty.availabilityStatus).toBe('Out of Stock');
      expect(empty.hasAvailableCopies()).toBe(false);

      // Verify virtual property is NOT actually stored in MongoDB document
      const rawDoc = await Book.collection.findOne({ _id: full._id });
      expect(rawDoc).not.toHaveProperty('availabilityStatus');
    });

    it('allows publishedYear to be omitted', async () => {
      const book = await Book.create(validBookData({ publishedYear: undefined }));
      expect(book.publishedYear).toBeUndefined();
    });

    it('creates unique isbn index and search indexes', async () => {
      const indexes = await Book.collection.indexes();
      const indexKeys = indexes.map((idx) => Object.keys(idx.key)[0]);
      const isbnIndex = indexes.find((idx) => idx.key.isbn === 1);

      expect(isbnIndex?.unique).toBe(true);
      expect(indexKeys).toContain('title');
      expect(indexKeys).toContain('author');
      expect(indexKeys).toContain('category');
    });
  });

  describe('Empty and missing inputs', () => {
    it.each(['title', 'author', 'isbn', 'category', 'totalCopies', 'availableCopies'])(
      'fails when required field "%s" is missing',
      async (field) => {
        const data = validBookData();
        delete data[field];
        await expect(Book.create(data)).rejects.toThrow(/ValidationError|required/i);
      }
    );

    it('fails when title, author, or isbn are empty/whitespace strings', async () => {
      await expect(Book.create(validBookData({ title: '   ' }))).rejects.toThrow();
      await expect(Book.create(validBookData({ author: '' }))).rejects.toThrow();
      await expect(Book.create(validBookData({ isbn: '   ' }))).rejects.toThrow();
    });
  });

  describe('Very large inputs', () => {
    it('rejects extremely long title, author, and ISBN strings', async () => {
      await expect(Book.create(validBookData({ title: 'A'.repeat(201) }))).rejects.toThrow();
      await expect(Book.create(validBookData({ author: 'B'.repeat(151) }))).rejects.toThrow();
      await expect(Book.create(validBookData({ isbn: '9'.repeat(100) }))).rejects.toThrow();
    });

    it('rejects very large totalCopies and availableCopies values', async () => {
      await expect(Book.create(validBookData({ totalCopies: 10001 }))).rejects.toThrow();
      await expect(
        Book.create(validBookData({ totalCopies: 10001, availableCopies: 10001 }))
      ).rejects.toThrow();
    });
  });

  describe('Constraint and duplicate edge cases', () => {
    it('rejects duplicate ISBN entries with MongoDB E11000', async () => {
      await Book.create(validBookData({ isbn: '978-0-13-235088-4' }));
      await expect(
        Book.create(validBookData({ title: 'Different Title', isbn: '9780132350884' }))
      ).rejects.toMatchObject({ code: 11000 });
    });

    it('rejects negative availableCopies, totalCopies equal to 0, and availableCopies > totalCopies', async () => {
      await expect(Book.create(validBookData({ availableCopies: -1 }))).rejects.toThrow();
      await expect(Book.create(validBookData({ totalCopies: 0, availableCopies: 0 }))).rejects.toThrow();
      await expect(Book.create(validBookData({ totalCopies: 3, availableCopies: 4 }))).rejects.toThrow();
    });

    it('rejects invalid publishedYear values', async () => {
      await expect(Book.create(validBookData({ publishedYear: 1200 }))).rejects.toThrow();
      await expect(
        Book.create(validBookData({ publishedYear: new Date().getFullYear() + 5 }))
      ).rejects.toThrow();
      await expect(Book.create(validBookData({ publishedYear: 2020.5 }))).rejects.toThrow();
    });
  });
});
