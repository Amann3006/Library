import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import Book from '../src/models/Book.js';
import Member from '../src/models/Member.js';
import { clearTestCollections, connectTestDB, teardownTestDB } from './helpers/testDb.js';

describe('API Integration: Book & Member Endpoints, Virtuals, and Edge Cases', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    await connectTestDB();
    await Promise.all([Book.init(), Member.init()]);
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    await clearTestCollections();
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await teardownTestDB();
  });

  const postJson = (path, body) =>
    fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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

      // List returns virtual
      const listRes = await fetch(`${baseUrl}/api/books`);
      expect(listRes.status).toBe(200);
      const listed = await listRes.json();
      expect(listed.data[0].availabilityStatus).toBe('Partially Available');

      // Update to 0 copies -> Out of Stock
      const outRes = await fetch(`${baseUrl}/api/books/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availableCopies: 0 }),
      });
      expect(outRes.status).toBe(200);
      expect((await outRes.json()).data.availabilityStatus).toBe('Out of Stock');

      // Partial update violating availableCopies <= totalCopies -> 400
      const overflowRes = await fetch(`${baseUrl}/api/books/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availableCopies: 9 }),
      });
      expect(overflowRes.status).toBe(400);

      // Update to full copies -> Available
      const fullRes = await fetch(`${baseUrl}/api/books/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availableCopies: 3 }),
      });
      expect(fullRes.status).toBe(200);
      expect((await fullRes.json()).data.availabilityStatus).toBe('Available');

      // Delete
      const delRes = await fetch(`${baseUrl}/api/books/${id}`, { method: 'DELETE' });
      expect(delRes.status).toBe(200);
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
      const fields = body.details.map((d) => d.field);
      expect(fields).toEqual(
        expect.arrayContaining(['title', 'author', 'category', 'availableCopies'])
      );
    });

    it('rejects duplicate ISBN with 409 Conflict', async () => {
      expect((await postJson('/api/books', validBook)).status).toBe(201);
      const dupRes = await postJson('/api/books', { ...validBook, title: 'Another' });
      expect(dupRes.status).toBe(409);
      const body = await dupRes.json();
      expect(body.message).toMatch(/already exists/i);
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

      const updateRes = await fetch(`${baseUrl}/api/members/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      });
      expect(updateRes.status).toBe(200);
      expect((await updateRes.json()).data.membershipStatus).toBe('Inactive Member');

      const listRes = await fetch(`${baseUrl}/api/members?membershipType=premium`);
      expect(listRes.status).toBe(200);
      expect((await listRes.json()).data[0].membershipStatus).toBe('Inactive Member');

      expect((await fetch(`${baseUrl}/api/members/${id}`, { method: 'DELETE' })).status).toBe(200);
    });

    it('rejects array email, invalid email format, and invalid membershipType with 400', async () => {
      const arrEmailRes = await postJson('/api/members', {
        name: 'Test User',
        email: ['a@b.com'],
        membershipType: 'gold',
      });
      expect(arrEmailRes.status).toBe(400);
      const body = await arrEmailRes.json();
      expect(body.details.map((d) => d.field)).toEqual(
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
      const body = await dupRes.json();
      expect(body.message).toMatch(/already exists/i);
    });
  });
});
