import mongoose from 'mongoose';

const ISBN_PATTERN = /^(?:\d{9}[\dX]|\d{13})$/;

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
      unique: true,
      trim: true,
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
    availableCopies: {
      type: Number,
      required: [true, 'Available copies count is required.'],
      min: [0, 'Available copies cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Available copies must be a whole number.',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Book = mongoose.model('Book', bookSchema);

export default Book;
