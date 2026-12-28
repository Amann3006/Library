import mongoose from 'mongoose';

const BORROW_STATUSES = ['borrowed', 'returned'];

const borrowRecordSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book reference is required.'],
      index: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Member reference is required.'],
      index: true,
    },
    issueDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required.'],
      validate: {
        validator(value) {
          if (!value || !this.issueDate) return true;
          return value.getTime() > this.issueDate.getTime();
        },
        message: 'Due date must be after the issue date.',
      },
    },
    returnDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: BORROW_STATUSES,
        message: `Status must be one of: ${BORROW_STATUSES.join(', ')}.`,
      },
      default: 'borrowed',
      index: true,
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

// Prevent the same member from holding two active borrows of the same book simultaneously,
// while still allowing them to borrow it again after returning it.
borrowRecordSchema.index(
  { book: 1, member: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'borrowed' },
    name: 'unique_active_borrow',
  }
);

borrowRecordSchema.virtual('isOverdue').get(function getIsOverdue() {
  return this.status === 'borrowed' && this.dueDate instanceof Date && this.dueDate < new Date();
});

borrowRecordSchema.virtual('displayStatus').get(function getDisplayStatus() {
  if (this.status === 'returned') return 'Returned';
  if (this.dueDate instanceof Date && this.dueDate < new Date()) return 'Overdue';
  return 'Borrowed';
});

const BorrowRecord = mongoose.model('BorrowRecord', borrowRecordSchema);

export { BORROW_STATUSES };
export default BorrowRecord;
