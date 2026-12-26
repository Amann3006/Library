import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Member from '../src/models/Member.js';
import { clearTestCollections, connectTestDB, teardownTestDB } from './helpers/testDb.js';

const validMemberData = (overrides = {}) => ({
  name: 'Asha Verma',
  email: 'Asha.Verma@Example.com',
  phone: '+91 98765-43210',
  membershipType: 'student',
  isActive: true,
  ...overrides,
});

describe('Member Mongoose Schema', () => {
  beforeAll(async () => {
    await connectTestDB();
    await Member.init();
  });

  beforeEach(async () => {
    await clearTestCollections();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  describe('Valid records, defaults, virtuals, and instance methods', () => {
    it('creates a valid member, trims name, lowercases email, applies defaults, and adds timestamps', async () => {
      const member = await Member.create({
        name: '  Rohan Sharma  ',
        email: '  ROHAN@EXAMPLE.COM  ',
      });

      expect(member.name).toBe('Rohan Sharma');
      expect(member.email).toBe('rohan@example.com');
      expect(member.membershipType).toBe('regular');
      expect(member.isActive).toBe(true);
      expect(member.createdAt).toBeInstanceOf(Date);
      expect(member.updatedAt).toBeInstanceOf(Date);
    });

    it('computes membershipStatus virtual, includes it in JSON/Object, and does not persist it', async () => {
      const active = await Member.create(validMemberData({ isActive: true }));
      expect(active.membershipStatus).toBe('Active Member');
      expect(active.isMembershipActive()).toBe(true);
      expect(active.toJSON().membershipStatus).toBe('Active Member');
      expect(active.toObject().membershipStatus).toBe('Active Member');

      const inactive = await Member.create(
        validMemberData({ email: 'inactive@example.com', isActive: false })
      );
      expect(inactive.membershipStatus).toBe('Inactive Member');
      expect(inactive.isMembershipActive()).toBe(false);

      const rawDoc = await Member.collection.findOne({ _id: active._id });
      expect(rawDoc).not.toHaveProperty('membershipStatus');
    });

    it('creates unique email index and lookup indexes', async () => {
      const indexes = await Member.collection.indexes();
      const emailIndex = indexes.find((idx) => idx.key.email === 1);
      expect(emailIndex?.unique).toBe(true);
      expect(indexes.some((idx) => idx.key.membershipType === 1)).toBe(true);
      expect(indexes.some((idx) => idx.key.isActive === 1)).toBe(true);
    });
  });

  describe('Edge cases and invalid inputs', () => {
    it('rejects empty/missing name and email', async () => {
      await expect(Member.create(validMemberData({ name: '' }))).rejects.toThrow();
      await expect(Member.create(validMemberData({ name: '   ' }))).rejects.toThrow();
      await expect(Member.create(validMemberData({ email: '' }))).rejects.toThrow();
      await expect(Member.create({ email: 'only@example.com' })).rejects.toThrow();
      await expect(Member.create({ name: 'Only Name' })).rejects.toThrow();
    });

    it('rejects extremely long member names', async () => {
      await expect(Member.create(validMemberData({ name: 'N'.repeat(121) }))).rejects.toThrow();
    });

    it('rejects invalid email formats and invalid membershipType enum values', async () => {
      await expect(Member.create(validMemberData({ email: 'not-an-email' }))).rejects.toThrow();
      await expect(Member.create(validMemberData({ email: 'a@b' }))).rejects.toThrow();
      await expect(Member.create(validMemberData({ membershipType: 'vip' }))).rejects.toThrow();
    });

    it('rejects duplicate emails case-insensitively with E11000', async () => {
      await Member.create(validMemberData({ email: 'dupe@example.com' }));
      await expect(
        Member.create(validMemberData({ name: 'Second User', email: 'DUPE@EXAMPLE.COM' }))
      ).rejects.toMatchObject({ code: 11000 });
    });

    it('rejects invalid phone formats', async () => {
      await expect(Member.create(validMemberData({ phone: 'abc' }))).rejects.toThrow();
      await expect(Member.create(validMemberData({ phone: '1'.repeat(25) }))).rejects.toThrow();
    });
  });
});
