import mongoose from 'mongoose';

// Provide deterministic test-only settings so tests never rely on local server/.env secrets.
process.env.NODE_ENV = 'test';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_only_jwt_secret_for_vitest_suite_min_32_chars';
}
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

const TEST_MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/library_management_day6_test';

export const connectTestDB = async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
  }
};

export const clearTestCollections = async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
};

export const teardownTestDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
};
