export const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;
export const MAX_COPIES = 10000;
export const MIN_PUBLISHED_YEAR = 1450;

export const normalizeIsbn = (value) =>
  typeof value === 'string' ? value.trim().replace(/[\s-]+/g, '').toUpperCase() : '';

/**
 * Validates a typed book payload (strict types enforced to match the Express backend).
 * Used directly by unit tests and after parsing raw HTML form values inside BookForm.jsx.
 */
export function validateBookPayload(payload) {
  const errors = {};

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { form: 'Book data must be a valid object.' };
  }

  // Title
  if (typeof payload.title !== 'string') {
    errors.title = 'Title must be a text string.';
  } else if (!payload.title.trim()) {
    errors.title = 'Enter a book title.';
  } else if (payload.title.trim().length > 200) {
    errors.title = 'Title cannot exceed 200 characters.';
  }

  // Author
  if (typeof payload.author !== 'string') {
    errors.author = 'Author must be a text string.';
  } else if (!payload.author.trim()) {
    errors.author = 'Enter the author name.';
  } else if (payload.author.trim().length > 150) {
    errors.author = 'Author name cannot exceed 150 characters.';
  }

  // ISBN
  if (typeof payload.isbn !== 'string') {
    errors.isbn = 'ISBN must be a text string.';
  } else {
    const normalized = normalizeIsbn(payload.isbn);
    if (!normalized) {
      errors.isbn = 'Enter an ISBN-10 or ISBN-13.';
    } else if (normalized.length > 13 || !ISBN_PATTERN.test(normalized)) {
      errors.isbn = 'ISBN must be a valid ISBN-10 or ISBN-13 (hyphens and spaces allowed).';
    }
  }

  // Category
  if (typeof payload.category !== 'string') {
    errors.category = 'Category must be a text string.';
  } else if (!payload.category.trim()) {
    errors.category = 'Enter a category (for example, Computer Science or Fiction).';
  } else if (payload.category.trim().length > 80) {
    errors.category = 'Category cannot exceed 80 characters.';
  }

  // Total copies
  const totalValid =
    typeof payload.totalCopies === 'number' &&
    !Number.isNaN(payload.totalCopies) &&
    Number.isInteger(payload.totalCopies);

  if (payload.totalCopies === undefined || payload.totalCopies === null) {
    errors.totalCopies = 'Enter the total number of copies.';
  } else if (!totalValid) {
    errors.totalCopies = 'Total copies must be a whole number.';
  } else if (payload.totalCopies < 1) {
    errors.totalCopies = 'Total copies must be at least 1.';
  } else if (payload.totalCopies > MAX_COPIES) {
    errors.totalCopies = `Total copies cannot exceed ${MAX_COPIES.toLocaleString()}.`;
  }

  // Available copies
  const availableValid =
    typeof payload.availableCopies === 'number' &&
    !Number.isNaN(payload.availableCopies) &&
    Number.isInteger(payload.availableCopies);

  if (payload.availableCopies === undefined || payload.availableCopies === null) {
    errors.availableCopies = 'Enter the number of available copies.';
  } else if (!availableValid) {
    errors.availableCopies = 'Available copies must be a whole number.';
  } else if (payload.availableCopies < 0) {
    errors.availableCopies = 'Available copies cannot be negative.';
  } else if (payload.availableCopies > MAX_COPIES) {
    errors.availableCopies = `Available copies cannot exceed ${MAX_COPIES.toLocaleString()}.`;
  } else if (totalValid && payload.totalCopies >= 1 && payload.availableCopies > payload.totalCopies) {
    errors.availableCopies = 'Available copies cannot exceed total copies.';
  }

  // Optional published year
  if (payload.publishedYear !== undefined && payload.publishedYear !== null) {
    const maxYear = new Date().getFullYear() + 1;
    if (
      typeof payload.publishedYear !== 'number' ||
      Number.isNaN(payload.publishedYear) ||
      !Number.isInteger(payload.publishedYear)
    ) {
      errors.publishedYear = 'Published year must be a whole number.';
    } else if (payload.publishedYear < MIN_PUBLISHED_YEAR || payload.publishedYear > maxYear) {
      errors.publishedYear = `Published year must be between ${MIN_PUBLISHED_YEAR} and ${maxYear}.`;
    }
  }

  return errors;
}

/**
 * Converts HTML string form values into a typed payload (preserving invalid inputs
 * as non-numbers so validateBookPayload reports clear messages).
 */
export function parseBookFormValues(values) {
  const parseNumericField = (raw) => {
    if (raw === '' || raw === null || raw === undefined) return undefined;
    if (typeof raw !== 'string') return raw;
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const num = Number(trimmed);
    return Number.isNaN(num) ? raw : num;
  };

  const payload = {
    title: values.title,
    author: values.author,
    isbn: values.isbn,
    category: values.category,
    totalCopies: parseNumericField(values.totalCopies),
    availableCopies: parseNumericField(values.availableCopies),
  };

  if (values.publishedYear !== '' && values.publishedYear !== undefined && values.publishedYear !== null) {
    payload.publishedYear = parseNumericField(values.publishedYear);
  }

  return payload;
}

export function sanitizeBookPayload(values) {
  const parsed = parseBookFormValues(values);
  const payload = {
    title: parsed.title.trim(),
    author: parsed.author.trim(),
    isbn: parsed.isbn.trim(),
    category: parsed.category.trim(),
    totalCopies: parsed.totalCopies,
    availableCopies: parsed.availableCopies,
  };
  if (parsed.publishedYear !== undefined) {
    payload.publishedYear = parsed.publishedYear;
  }
  return payload;
}
