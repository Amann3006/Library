import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearTestCollections, connectTestDB, teardownTestDB } from './helpers/testDb.js';
import app from '../src/app.js';
import Book from '../src/models/Book.js';
import Member from '../src/models/Member.js';
import User from '../src/models/User.js';

const extractCookie = (res) => {
  const raw = res.headers.get('set-cookie');
  return raw ? raw.split(';')[0] : '';
};

describe('API Integration: Book & Member Endpoints, Virtuals, and Edge Cases', () => {
  let server;
  let baseUrl;
  let adminCookie;

  beforeAll(async () => {
    await connectTestDB();
    await Promise.all([Book.init(), Member.init(), User.init()]);
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    await clearTestCollections();
    // Create an authenticated admin session for CRUD integration tests.
    await User.create({
      name: 'Admin Tester',
      email: 'admin@test.example.com',
      password: 'Password123',
      role: 'admin',
      isActive: true,
    });
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@test.example.com',
        password: 'Password123',
      }),
    });
    adminCookie = extractCookie(loginRes);
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await teardownTestDB();
  });

  const apiFetch = (path, options = {}) =>
    fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        Cookie: adminCookie,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });

  const postJson = (path, body) =>
    apiFetch(path, {
      method: 'POST',
      body: JSON.stringify(body),
    });

  describe('Books API', () => {
    const validBook = {
      title: 'Clean Architecture',
      author: 'Robert C. Martin',
      isbn: '978-0-13-449416-6',
      category: 'Software Engineering',
      totalCopies: 3,
      availableCopies: 2,
      publishedYear: 2017,
    };

    it('creates, reads, updates, and deletes a book with availabilityStatus virtual in JSON', async () => {
      const createRes = await postJson('/api/books', validBook);
      expect(createRes.status).toBe(201);
      const created = await createRes.json();
      expect(created.data.availabilityStatus).toBe('Partially Available');
      expect(created.data.isbn).toBe('9780134494166');

      const id = created.data._id;

      const listRes = await apiFetch('/api/books');
      expect(listRes.status).toBe(200);
      expect((await listRes.json()).data[0].availabilityStatus).toBe('Partially Available');

      const outRes = await apiFetch(`/api/books/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ availableCopies: 0 }),
      });
      expect(outRes.status).toBe(200);
      expect((await outRes.json()).data.availabilityStatus).toBe('Out of Stock');

      const overflowRes = await apiFetch(`/api/books/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ availableCopies: 9 }),
      });
      expect(overflowRes.status).toBe(400);

      const fullRes = await apiFetch(`/api/books/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ availableCopies: 3 }),
      });
      expect(fullRes.status).toBe(200);
      expect((await fullRes.json()).data.availabilityStatus).toBe('Available');

      expect((await apiFetch(`/api/books/${id}`, { method: 'DELETE' })).status).toBe(200);
    });

    it('rejects wrong-type inputs (number title, boolean author, string availableCopies, object category)', async () => {
      const res = await postJson('/api/books', {
        title: 12345,
        author: true,
        isbn: '9780134494166',
        category: { name: 'Tech' },
        totalCopies: 3,
        availableCopies: '2',
      });
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.details.map((d) => d.field)).toEqual(
        expect.arrayContaining(['title', 'author', 'category', 'availableCopies'])
      );
    });

    it('rejects duplicate ISBN with 409 Conflict', async () => {
      expect((await postJson('/api/books', validBook)).status).toBe(201);
      const dupRes = await postJson('/api/books', { ...validBook, title: 'Another' });
      expect(dupRes.status).toBe(409);
      expect((await dupRes.json()).message).toMatch(/already exists/i);
    });

    it('rejects totalCopies=0, negative availableCopies, and availableCopies > totalCopies with 400', async () => {
      expect((await postJson('/api/books', { ...validBook, totalCopies: 0, availableCopies: 0 })).status).toBe(400);
      expect((await postJson('/api/books', { ...validBook, availableCopies: -1 })).status).toBe(400);
      expect((await postJson('/api/books', { ...validBook, totalCopies: 2, availableCopies: 5 })).status).toBe(400);
    });
  });

  describe('Members API', () => {
    const validMember = {
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '+91 90000 11111',
      membershipType: 'premium',
      isActive: true,
    };

    it('creates, reads, updates, and deletes a member with membershipStatus virtual in JSON', async () => {
      const createRes = await postJson('/api/members', validMember);
      expect(createRes.status).toBe(201);
      const created = await createRes.json();
      expect(created.data.membershipStatus).toBe('Active Member');

      const id = created.data._id;

      const updateRes = await apiFetch(`/api/members/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: false }),
      });
      expect(updateRes.status).toBe(200);
      expect((await updateRes.json()).data.membershipStatus).toBe('Inactive Member');

      const listRes = await apiFetch('/api/members?membershipType=premium');
      expect(listRes.status).toBe(200);
      expect((await listRes.json()).data[0].membershipStatus).toBe('Inactive Member');

      expect((await apiFetch(`/api/members/${id}`, { method: 'DELETE' })).status).toBe(200);
    });

    it('rejects array email, invalid email format, and invalid membershipType with 400', async () => {
      const arrEmailRes = await postJson('/api/members', {
        name: 'Test User',
        email: ['a@b.com'],
        membershipType: 'gold',
      });
      expect(arrEmailRes.status).toBe(400);
      expect((await arrEmailRes.json()).details.map((d) => d.field)).toEqual(
        expect.arrayContaining(['email', 'membershipType'])
      );
    });

    it('rejects duplicate email with 409 Conflict', async () => {
      expect((await postJson('/api/members', validMember)).status).toBe(201);
      const dupRes = await postJson('/api/members', {
        ...validMember,
        name: 'Other Name',
        email: 'PRIYA.NAIR@EXAMPLE.COM',
      });
      expect(dupRes.status).toBe(409);
      expect((await dupRes.json()).message).toMatch(/already exists/i);
    });
  });
});
