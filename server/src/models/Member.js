import crypto from 'node:crypto';
import mongoose from 'mongoose';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;
const MEMBERSHIP_TYPES = ['student', 'regular', 'premium'];

const generateMembershipId = () => {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MEM-${year}-${code}`;
};

const memberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Member name is required.'],
      trim: true,
      minlength: [2, 'Member name must be at least 2 characters.'],
      maxlength: [120, 'Member name cannot exceed 120 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      unique: true, // Creates a unique MongoDB index (handled as E11000 -> 409 in errorHandler).
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email address cannot exceed 254 characters.'],
      validate: {
        validator: (value) => EMAIL_PATTERN.test(value),
        message: 'Please provide a valid email address.',
      },
    },
    phone: {
      type: String,
      required: false,
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters.'],
      validate: {
        validator(value) {
          if (value === undefined || value === null || value === '') return true;
          return PHONE_PATTERN.test(value);
        },
        message: 'Phone number must be 7-20 characters and contain only digits, spaces, +, -, or parentheses.',
      },
    },
    membershipType: {
      type: String,
      required: [true, 'Membership type is required.'],
      trim: true,
      lowercase: true,
      enum: {
        values: MEMBERSHIP_TYPES,
        message: `Membership type must be one of: ${MEMBERSHIP_TYPES.join(', ')}.`,
      },
      default: 'regular',
    },
    membershipId: {
      type: String,
      unique: true,
      sparse: true, // Keeps legacy members without membershipId compatible.
      trim: true,
      uppercase: true,
      minlength: [4, 'Membership ID must be at least 4 characters.'],
      maxlength: [30, 'Membership ID cannot exceed 30 characters.'],
      default: generateMembershipId,
    },
    isActive: {
      type: Boolean,
      default: true,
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

// Indexes for common member lookups and filters
memberSchema.index({ membershipType: 1 });
memberSchema.index({ isActive: 1 });

// Virtual property (computed dynamically, never stored in MongoDB)
memberSchema.virtual('membershipStatus').get(function getMembershipStatus() {
  return this.isActive ? 'Active Member' : 'Inactive Member';
});

// Instance method: check whether the member's subscription is active
memberSchema.methods.isMembershipActive = function isMembershipActive() {
  return Boolean(this.isActive);
};

const Member = mongoose.model('Member', memberSchema);

export { MEMBERSHIP_TYPES };
export default Member;
