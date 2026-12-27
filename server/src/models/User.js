import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USER_ROLES = ['admin', 'librarian', 'member'];
const SALT_ROUNDS = 12;

const stripPassword = (_doc, ret) => {
  delete ret.password;
  return ret;
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [120, 'Name cannot exceed 120 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      unique: true, // Creates a unique MongoDB index (E11000 -> 409 in errorHandler).
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email address cannot exceed 254 characters.'],
      validate: {
        validator: (value) => EMAIL_PATTERN.test(value),
        message: 'Please provide a valid email address.',
      },
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [8, 'Password must be at least 8 characters.'],
      maxlength: [128, 'Password cannot exceed 128 characters.'],
      select: false, // Never include password hashes in query results by default.
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: `Role must be one of: ${USER_ROLES.join(', ')}.`,
      },
      default: 'member',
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
    toJSON: { transform: stripPassword },
    toObject: { transform: stripPassword },
  }
);

// Hash password before saving whenever it is created or modified.
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  return next();
});

// Securely compare a plain-text candidate against the stored bcrypt hash.
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

export { USER_ROLES };
export default User;
