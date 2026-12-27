import { useEffect, useId, useRef, useState } from 'react';
import {
  parseBookFormValues,
  sanitizeBookPayload,
  validateBookPayload,
} from '../utils/validateBookForm.js';

const INITIAL_VALUES = {
  title: '',
  author: '',
  isbn: '',
  category: '',
  totalCopies: '1',
  availableCopies: '1',
  publishedYear: '',
};

const FIELD_ORDER = [
  'title',
  'author',
  'isbn',
  'category',
  'publishedYear',
  'totalCopies',
  'availableCopies',
];

export default function BookForm({
  isOpen,
  book = null,
  submitting = false,
  serverError = '',
  serverDetails = [],
  onClose,
  onSubmit,
}) {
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
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
      firstInputRef.current?.focus();
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [isOpen, book]);

  // Surface backend field validation errors (e.g., duplicate ISBN).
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

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose?.();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);

    if (fieldErrors[name]) {
      const nextErrors = validateBookPayload(parseBookFormValues(nextValues));
      setFieldErrors((prev) => {
        const updated = { ...prev };
        if (!nextErrors[name]) delete updated[name];
        else updated[name] = nextErrors[name];
        return updated;
      });
    }
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    if (!touched[name] && !values[name]) return;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const errors = validateBookPayload(parseBookFormValues(values));
    setFieldErrors((prev) => {
      const updated = { ...prev };
      if (errors[name]) updated[name] = errors[name];
      else delete updated[name];
      return updated;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const errors = validateBookPayload(parseBookFormValues(values));
    setFieldErrors(errors);

    const firstInvalid = FIELD_ORDER.find((field) => errors[field]);
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    onSubmit?.(sanitizeBookPayload(values));
  };

  const inputClass = (hasError) =>
    `min-h-11 w-full rounded-lg border px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
      hasError ? 'border-red-700 bg-red-50' : 'border-hairline-strong bg-white'
    }`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      closedby="closerequest"
      className="m-auto w-[min(540px,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border border-hairline bg-surface p-0 text-ink shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
        <h1 id={titleId} className="m-0 font-serif text-xl font-bold text-ink">
          {isEditing ? 'Edit Book' : 'Add New Book'}
        </h1>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close dialog"
          className="grid h-8 w-8 place-items-center rounded-lg text-xl leading-none text-ink-muted transition hover:bg-subtle hover:text-ink"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 px-5 py-4">
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {serverError}
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor="book-title" className="text-sm font-semibold text-ink">
            Title <span aria-hidden="true" className="text-red-700">*</span>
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
            className={inputClass(Boolean(fieldErrors.title))}
          />
          {fieldErrors.title && (
            <p id="book-title-error" className="m-0 text-xs text-red-700">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="book-author" className="text-sm font-semibold text-ink">
            Author <span aria-hidden="true" className="text-red-700">*</span>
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
            className={inputClass(Boolean(fieldErrors.author))}
          />
          {fieldErrors.author && (
            <p id="book-author-error" className="m-0 text-xs text-red-700">
              {fieldErrors.author}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="book-isbn" className="text-sm font-semibold text-ink">
            ISBN <span aria-hidden="true" className="text-red-700">*</span>
          </label>
          <span id="book-isbn-hint" className="text-xs text-ink-muted">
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
            aria-describedby={fieldErrors.isbn ? 'book-isbn-hint book-isbn-error' : 'book-isbn-hint'}
            className={inputClass(Boolean(fieldErrors.isbn))}
          />
          {fieldErrors.isbn && (
            <p id="book-isbn-error" className="m-0 text-xs text-red-700">
              {fieldErrors.isbn}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="book-category" className="text-sm font-semibold text-ink">
              Category <span aria-hidden="true" className="text-red-700">*</span>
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
              list="book-category-suggestions"
              value={values.category}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={fieldErrors.category ? 'true' : 'false'}
              aria-describedby={fieldErrors.category ? 'book-category-error' : undefined}
              className={inputClass(Boolean(fieldErrors.category))}
            />
            <datalist id="book-category-suggestions">
              <option value="Computer Science" />
              <option value="Systems Design" />
              <option value="Fiction" />
              <option value="Non-Fiction" />
              <option value="Mathematics" />
              <option value="History" />
            </datalist>
            {fieldErrors.category && (
              <p id="book-category-error" className="m-0 text-xs text-red-700">
                {fieldErrors.category}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="book-published-year" className="text-sm font-semibold text-ink">
              Published Year
            </label>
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
              className={inputClass(Boolean(fieldErrors.publishedYear))}
            />
            {fieldErrors.publishedYear && (
              <p id="book-year-error" className="m-0 text-xs text-red-700">
                {fieldErrors.publishedYear}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="book-total-copies" className="text-sm font-semibold text-ink">
              Total Copies <span aria-hidden="true" className="text-red-700">*</span>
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
              className={inputClass(Boolean(fieldErrors.totalCopies))}
            />
            {fieldErrors.totalCopies && (
              <p id="book-total-copies-error" className="m-0 text-xs text-red-700">
                {fieldErrors.totalCopies}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="book-copies" className="text-sm font-semibold text-ink">
              Available Copies <span aria-hidden="true" className="text-red-700">*</span>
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
              className={inputClass(Boolean(fieldErrors.availableCopies))}
            />
            {fieldErrors.availableCopies && (
              <p id="book-copies-error" className="m-0 text-xs text-red-700">
                {fieldErrors.availableCopies}
              </p>
            )}
          </div>
        </div>

        <div className="-mx-5 -mb-4 flex justify-end gap-2.5 border-t border-hairline bg-subtle px-5 py-3.5">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-10 rounded-lg border border-hairline-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-parchment"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-10 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Book'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
