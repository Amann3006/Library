import { describe, expect, it } from 'vitest';
import {
  parseBookFormValues,
  validateBookPayload,
} from '../utils/validateBookForm.js';

const validPayload = (overrides = {}) => ({
  title: 'Clean Code',
  author: 'Robert C. Martin',
  isbn: '978-0-13-235088-4',
  category: 'Computer Science',
  totalCopies: 5,
  availableCopies: 4,
  publishedYear: 2008,
  ...overrides,
});

describe('validateBookPayload — Edge Cases', () => {
  it('accepts a valid book payload', () => {
    expect(validateBookPayload(validPayload())).toEqual({});
  });

  describe('Empty inputs', () => {
    it('flags missing/empty title, author, isbn, category, totalCopies, and availableCopies', () => {
      const errors = validateBookPayload(
        parseBookFormValues({
          title: '   ',
          author: '',
          isbn: '   ',
          category: '',
          totalCopies: '',
          availableCopies: '',
          publishedYear: '',
        })
      );

      expect(errors.title).toBeTruthy();
      expect(errors.author).toBeTruthy();
      expect(errors.isbn).toBeTruthy();
      expect(errors.category).toBeTruthy();
      expect(errors.totalCopies).toBeTruthy();
      expect(errors.availableCopies).toBeTruthy();
    });
  });

  describe('Very large inputs', () => {
    it('rejects extremely long title, author, isbn, and category strings', () => {
      const errors = validateBookPayload(
        validPayload({
          title: 'T'.repeat(201),
          author: 'A'.repeat(151),
          isbn: '9'.repeat(100),
          category: 'C'.repeat(81),
        })
      );

      expect(errors.title).toMatch(/200/);
      expect(errors.author).toMatch(/150/);
      expect(errors.isbn).toBeTruthy();
      expect(errors.category).toMatch(/80/);
    });

    it('rejects extremely large totalCopies and availableCopies', () => {
      const errors = validateBookPayload(
        validPayload({ totalCopies: 999999, availableCopies: 999999 })
      );
      expect(errors.totalCopies).toBeTruthy();
      expect(errors.availableCopies).toBeTruthy();
    });
  });

  describe('Wrong-type inputs', () => {
    it('rejects number title, boolean author, string availableCopies, and array/object category', () => {
      const errors = validateBookPayload({
        title: 12345,
        author: true,
        isbn: ['9780132350884'],
        category: { name: 'Tech' },
        totalCopies: '5',
        availableCopies: '3',
        publishedYear: '2020',
      });

      expect(errors.title).toMatch(/string/i);
      expect(errors.author).toMatch(/string/i);
      expect(errors.isbn).toMatch(/string/i);
      expect(errors.category).toMatch(/string/i);
      expect(errors.totalCopies).toMatch(/whole number/i);
      expect(errors.availableCopies).toMatch(/whole number/i);
      expect(errors.publishedYear).toMatch(/whole number/i);
    });

    it('rejects array category and negative/decimal/overflow copy counts', () => {
      const errors = validateBookPayload(
        validPayload({
          category: ['Fiction'],
          totalCopies: 0,
          availableCopies: -2,
        })
      );
      expect(errors.category).toBeTruthy();
      expect(errors.totalCopies).toMatch(/at least 1/i);
      expect(errors.availableCopies).toMatch(/negative/i);

      const overflowErrors = validateBookPayload(
        validPayload({ totalCopies: 2, availableCopies: 5 })
      );
      expect(overflowErrors.availableCopies).toMatch(/exceed total copies/i);
    });
  });
});
