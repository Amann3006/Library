import mongoose from 'mongoose';

const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;
const MAX_COPIES = 10000;
const MIN_PUBLISHED_YEAR = 1450;

export const normalizeIsbn = (value) =>
  typeof value === 'string' ? value.trim().replace(/[\s-]+/g, '').toUpperCase() : value;

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required.'],
      trim: true,
      minlength: [1, 'Book title cannot be empty.'],
      maxlength: [200, 'Book title cannot exceed 200 characters.'],
    },
    author: {
      type: String,
      required: [true, 'Author name is required.'],
      trim: true,
      minlength: [1, 'Author name cannot be empty.'],
      maxlength: [150, 'Author name cannot exceed 150 characters.'],
    },
    isbn: {
      type: String,
      required: [true, 'ISBN is required.'],
      unique: true, // Creates a unique MongoDB index (handled as E11000 -> 409 in errorHandler).
      trim: true,
      maxlength: [13, 'Normalized ISBN cannot exceed 13 characters.'],
      set: normalizeIsbn,
      validate: {
        validator: (value) => ISBN_PATTERN.test(value),
        message: 'ISBN must be a valid ISBN-10 or ISBN-13 (hyphens and spaces are allowed).',
      },
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
      minlength: [1, 'Category cannot be empty.'],
      maxlength: [80, 'Category cannot exceed 80 characters.'],
    },
    totalCopies: {
      type: Number,
      required: [true, 'Total copies count is required.'],
      min: [1, 'Total copies must be at least 1.'],
      max: [MAX_COPIES, `Total copies cannot exceed ${MAX_COPIES}.`],
      validate: {
        validator: Number.isInteger,
        message: 'Total copies must be a whole number.',
      },
    },
    availableCopies: {
      type: Number,
      required: [true, 'Available copies count is required.'],
      min: [0, 'Available copies cannot be negative.'],
      max: [MAX_COPIES, `Available copies cannot exceed ${MAX_COPIES}.`],
      validate: [
        {
          validator: Number.isInteger,
          message: 'Available copies must be a whole number.',
        },
        {
          validator(value) {
            if (typeof this.totalCopies !== 'number') return true;
            return value <= this.totalCopies;
          },
          message: 'Available copies cannot exceed total copies.',
        },
      ],
    },
    publishedYear: {
      type: Number,
      required: false,
      validate: {
        validator(value) {
          if (value === undefined || value === null) return true;
          const maxYear = new Date().getFullYear() + 1;
          return Number.isInteger(value) && value >= MIN_PUBLISHED_YEAR && value <= maxYear;
        },
        message: () =>
          `Published year must be a whole number between ${MIN_PUBLISHED_YEAR} and ${
            new Date().getFullYear() + 1
          }.`,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for frequently searched and filtered catalog fields
bookSchema.index({ title: 1 });
bookSchema.index({ author: 1 });
bookSchema.index({ category: 1 });

// Virtual property (computed dynamically, never stored in MongoDB)
bookSchema.virtual('availabilityStatus').get(function getAvailabilityStatus() {
  if (this.availableCopies === 0) return 'Out of Stock';
  if (this.availableCopies < this.totalCopies) return 'Partially Available';
  return 'Available';
});

// Instance method: check whether at least one copy can be borrowed
bookSchema.methods.hasAvailableCopies = function hasAvailableCopies() {
  return this.availableCopies > 0;
};

const Book = mongoose.model('Book', bookSchema);

export { MAX_COPIES, MIN_PUBLISHED_YEAR };
export default Book;
