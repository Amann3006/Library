import { useEffect, useId, useRef, useState } from 'react';

const INITIAL_VALUES = {
  title: '',
  author: '',
  isbn: '',
  category: '',
  totalCopies: '1',
  availableCopies: '1',
  publishedYear: '',
};

const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;

function validateForm(values) {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Enter a book title.';
  } else if (values.title.trim().length > 200) {
    errors.title = 'Title cannot exceed 200 characters.';
  }

  if (!values.author.trim()) {
    errors.author = 'Enter the author name.';
  } else if (values.author.trim().length > 150) {
    errors.author = 'Author name cannot exceed 150 characters.';
  }

  const normalizedIsbn = values.isbn.trim().replace(/[\s-]+/g, '').toUpperCase();
  if (!normalizedIsbn) {
    errors.isbn = 'Enter an ISBN-10 or ISBN-13.';
  } else if (!ISBN_PATTERN.test(normalizedIsbn)) {
    errors.isbn = 'ISBN must have 10 or 13 characters (digits, with optional X on ISBN-10).';
  }

  if (!values.category.trim()) {
    errors.category = 'Enter a category (for example, Fiction or Programming).';
  } else if (values.category.trim().length > 80) {
    errors.category = 'Category cannot exceed 80 characters.';
  }

  let parsedTotal = null;
  if (values.totalCopies === '') {
    errors.totalCopies = 'Enter the total number of copies.';
  } else {
    parsedTotal = Number(values.totalCopies);
    if (!Number.isInteger(parsedTotal) || parsedTotal < 1 || parsedTotal > 10000) {
      errors.totalCopies = 'Total copies must be a whole number between 1 and 10,000.';
    }
  }

  if (values.availableCopies === '') {
    errors.availableCopies = 'Enter the number of available copies.';
  } else {
    const parsed = Number(values.availableCopies);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10000) {
      errors.availableCopies = 'Available copies must be a whole number between 0 and 10,000.';
    } else if (parsedTotal !== null && Number.isInteger(parsedTotal) && parsed > parsedTotal) {
      errors.availableCopies = 'Available copies cannot exceed total copies.';
    }
  }

  if (values.publishedYear !== '') {
    const parsedYear = Number(values.publishedYear);
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(parsedYear) || parsedYear < 1450 || parsedYear > maxYear) {
      errors.publishedYear = `Published year must be between 1450 and ${maxYear}.`;
    }
  }

  return errors;
}

export default function BookFormModal({ isOpen, book, submitting, serverError, serverDetails, onClose, onSubmit }) {
  const dialogRef = useRef(null);
  const firstInputRef = useRef(null);
  const fieldRefs = useRef({});
  const titleId = useId();
  const isEditing = Boolean(book);

  const [values, setValues] = useState(INITIAL_VALUES);
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setValues(
        book
          ? {
              title: book.title || '',
              author: book.author || '',
              isbn: book.isbn || '',
              category: book.category || '',
              totalCopies: String(book.totalCopies ?? Math.max(1, book.availableCopies ?? 1)),
              availableCopies: String(book.availableCopies ?? 0),
              publishedYear: book.publishedYear ? String(book.publishedYear) : '',
            }
          : INITIAL_VALUES
      );
      setTouched({});
      setFieldErrors({});
      if (!dialog.open) {
        dialog.showModal();
      }
      firstInputRef.current?.focus();
    } else if (dialog.open) {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [isOpen, book]);

  // Surface server-side field validation details (e.g., duplicate ISBN).
  useEffect(() => {
    if (!isOpen || !serverDetails?.length) return;
    const mapped = {};
    for (const detail of serverDetails) {
      if (detail.field) {
        mapped[detail.field] = detail.message;
      }
    }
    if (Object.keys(mapped).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...mapped }));
    }
  }, [isOpen, serverDetails]);

  // Light-dismiss fallback for browsers without native dialog closedby support (Safari).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const onPointerDown = (event) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);

    // Clear field error on input as soon as the user fixes it.
    if (fieldErrors[name]) {
      const nextErrors = validateForm(nextValues);
      setFieldErrors((prev) => {
        const updated = { ...prev };
        if (!nextErrors[name]) {
          delete updated[name];
        } else {
          updated[name] = nextErrors[name];
        }
        return updated;
      });
    }
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    if (!touched[name] && !values[name]) return;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const errors = validateForm(values);
    setFieldErrors((prev) => {
      const updated = { ...prev };
      if (errors[name]) {
        updated[name] = errors[name];
      } else {
        delete updated[name];
      }
      return updated;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const errors = validateForm(values);
    setFieldErrors(errors);

    const firstInvalidField = [
      'title',
      'author',
      'isbn',
      'category',
      'totalCopies',
      'availableCopies',
      'publishedYear',
    ].find((field) => errors[field]);
    if (firstInvalidField) {
      fieldRefs.current[firstInvalidField]?.focus();
      return;
    }

    const payload = {
      title: values.title.trim(),
      author: values.author.trim(),
      isbn: values.isbn.trim(),
      category: values.category.trim(),
      totalCopies: Number(values.totalCopies),
      availableCopies: Number(values.availableCopies),
    };
    if (values.publishedYear !== '') {
      payload.publishedYear = Number(values.publishedYear);
    }
    onSubmit(payload);
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby={titleId}
      onClose={handleClose}
      closedby="closerequest"
    >
      <div className="modal-header">
        <h1 id={titleId} className="modal-title">
          {isEditing ? 'Edit Book' : 'Add New Book'}
        </h1>
        <button
          type="button"
          className="icon-close-btn"
          onClick={handleClose}
          aria-label="Close dialog"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="modal-form">
        {serverError && (
          <div className="form-alert" role="alert">
            {serverError}
          </div>
        )}

        <div className="field">
          <label htmlFor="book-title">
            Title <span aria-hidden="true" className="required-mark">*</span>
          </label>
          <input
            ref={(el) => {
              firstInputRef.current = el;
              fieldRefs.current.title = el;
            }}
            id="book-title"
            name="title"
            type="text"
            required
            maxLength={200}
            value={values.title}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={fieldErrors.title ? 'true' : 'false'}
            aria-describedby={fieldErrors.title ? 'book-title-error' : undefined}
            autoComplete="off"
          />
          {fieldErrors.title && (
            <p id="book-title-error" className="field-error">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="book-author">
            Author <span aria-hidden="true" className="required-mark">*</span>
          </label>
          <input
            ref={(el) => {
              fieldRefs.current.author = el;
            }}
            id="book-author"
            name="author"
            type="text"
            required
            maxLength={150}
            value={values.author}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={fieldErrors.author ? 'true' : 'false'}
            aria-describedby={fieldErrors.author ? 'book-author-error' : undefined}
            autoComplete="off"
          />
          {fieldErrors.author && (
            <p id="book-author-error" className="field-error">
              {fieldErrors.author}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="book-isbn">
            ISBN <span aria-hidden="true" className="required-mark">*</span>
          </label>
          <span id="book-isbn-hint" className="field-hint">
            ISBN-10 or ISBN-13 (hyphens and spaces are normalized automatically).
          </span>
          <input
            ref={(el) => {
              fieldRefs.current.isbn = el;
            }}
            id="book-isbn"
            name="isbn"
            type="text"
            required
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck="false"
            value={values.isbn}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={fieldErrors.isbn ? 'true' : 'false'}
            aria-describedby={
              fieldErrors.isbn ? 'book-isbn-hint book-isbn-error' : 'book-isbn-hint'
            }
          />
          {fieldErrors.isbn && (
            <p id="book-isbn-error" className="field-error">
              {fieldErrors.isbn}
            </p>
          )}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="book-category">
              Category <span aria-hidden="true" className="required-mark">*</span>
            </label>
            <input
              ref={(el) => {
                fieldRefs.current.category = el;
              }}
              id="book-category"
              name="category"
              type="text"
              required
              maxLength={80}
              value={values.category}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={fieldErrors.category ? 'true' : 'false'}
              aria-describedby={fieldErrors.category ? 'book-category-error' : undefined}
              list="book-category-suggestions"
            />
            <datalist id="book-category-suggestions">
              <option value="Computer Science" />
              <option value="Fiction" />
              <option value="History" />
              <option value="Mathematics" />
              <option value="Non-Fiction" />
              <option value="Science" />
            </datalist>
            {fieldErrors.category && (
              <p id="book-category-error" className="field-error">
                {fieldErrors.category}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="book-published-year">Published Year</label>
            <input
              ref={(el) => {
                fieldRefs.current.publishedYear = el;
              }}
              id="book-published-year"
              name="publishedYear"
              type="number"
              min="1450"
              max={new Date().getFullYear() + 1}
              step="1"
              inputMode="numeric"
              placeholder="Optional"
              value={values.publishedYear}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={fieldErrors.publishedYear ? 'true' : 'false'}
              aria-describedby={fieldErrors.publishedYear ? 'book-year-error' : undefined}
            />
            {fieldErrors.publishedYear && (
              <p id="book-year-error" className="field-error">
                {fieldErrors.publishedYear}
              </p>
            )}
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="book-total-copies">
              Total Copies <span aria-hidden="true" className="required-mark">*</span>
            </label>
            <input
              ref={(el) => {
                fieldRefs.current.totalCopies = el;
              }}
              id="book-total-copies"
              name="totalCopies"
              type="number"
              min="1"
              max="10000"
              step="1"
              inputMode="numeric"
              required
              value={values.totalCopies}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={fieldErrors.totalCopies ? 'true' : 'false'}
              aria-describedby={fieldErrors.totalCopies ? 'book-total-copies-error' : undefined}
            />
            {fieldErrors.totalCopies && (
              <p id="book-total-copies-error" className="field-error">
                {fieldErrors.totalCopies}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="book-copies">
              Available Copies <span aria-hidden="true" className="required-mark">*</span>
            </label>
            <input
              ref={(el) => {
                fieldRefs.current.availableCopies = el;
              }}
              id="book-copies"
              name="availableCopies"
              type="number"
              min="0"
              max="10000"
              step="1"
              inputMode="numeric"
              required
              value={values.availableCopies}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={fieldErrors.availableCopies ? 'true' : 'false'}
              aria-describedby={fieldErrors.availableCopies ? 'book-copies-error' : undefined}
            />
            {fieldErrors.availableCopies && (
              <p id="book-copies-error" className="field-error">
                {fieldErrors.availableCopies}
              </p>
            )}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Book'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
