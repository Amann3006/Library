import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearTestCollections, connectTestDB, teardownTestDB } from './helpers/testDb.js';
import app from '../src/app.js';
import { getEnv } from '../src/config/env.js';
import Book from '../src/models/Book.js';
import BorrowRecord from '../src/models/BorrowRecord.js';
import Member from '../src/models/Member.js';
import User from '../src/models/User.js';

describe('Day 8: BorrowRecord Relationships, Populate & REST Workflows', () => {
  let server;
  let baseUrl;
  let librarianCookie;
  let memberCookie;
  const { cookieName } = getEnv();

  const makeCookie = (user) => {
    const token = jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
    return `${cookieName}=${token}`;
  };

  beforeAll(async () => {
    await connectTestDB();
    await Promise.all([Book.init(), Member.init(), User.init(), BorrowRecord.init()]);
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    await clearTestCollections();
    const librarian = await User.create({
      name: 'Librarian User',
      email: 'lib@test.example.com',
      password: 'Password123',
      role: 'librarian',
    });
    const reader = await User.create({
      name: 'Reader User',
      email: 'reader@test.example.com',
      password: 'Password123',
      role: 'member',
    });
    librarianCookie = makeCookie(librarian);
    memberCookie = makeCookie(reader);
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await teardownTestDB();
  });

  const apiFetch = (path, options = {}, cookie = librarianCookie) =>
    fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        Cookie: cookie,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });

  it('auto-generates unique membershipId on Member records', async () => {
    const m1 = await Member.create({ name: 'Asha', email: 'asha@example.com' });
    const m2 = await Member.create({ name: 'Rohan', email: 'rohan@example.com' });
    expect(m1.membershipId).toMatch(/^MEM-\d{4}-[A-F0-9]{6}$/);
    expect(m2.membershipId).toMatch(/^MEM-\d{4}-[A-F0-9]{6}$/);
    expect(m1.membershipId).not.toBe(m2.membershipId);
  });

  it('issues a book (decrementing copies), populates Book & Member, returns it, and allows re-borrowing', async () => {
    const book = await Book.create({
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '9780132350884',
      category: 'Computer Science',
      totalCopies: 2,
      availableCopies: 2,
    });
    const member = await Member.create({ name: 'Asha Verma', email: 'asha@example.com' });

    // Issue
    const issueRes = await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({
        bookId: book._id.toString(),
        memberId: member._id.toString(),
      }),
    });
    expect(issueRes.status).toBe(201);
    const issued = await issueRes.json();
    expect(issued.data.status).toBe('borrowed');
    expect(issued.data.displayStatus).toBe('Borrowed');
    expect(issued.data.book.title).toBe('Clean Code');
    expect(issued.data.member.name).toBe('Asha Verma');
    expect(issued.data.member.membershipId).toBe(member.membershipId);
    expect(issued.book.availableCopies).toBe(1);
    expect(issued.book.availabilityStatus).toBe('Partially Available');

    const borrowId = issued.data._id;

    // Duplicate active borrow by same member -> 409
    const dupRes = await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({
        bookId: book._id.toString(),
        memberId: member._id.toString(),
      }),
    });
    expect(dupRes.status).toBe(409);

    // List populated history
    const listRes = await apiFetch('/api/borrows?status=borrowed');
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.count).toBe(1);
    expect(listJson.data[0].book.isbn).toBe('9780132350884');
    expect(listJson.data[0].member.email).toBe('asha@example.com');

    // Return book
    const returnRes = await apiFetch(`/api/borrows/${borrowId}/return`, { method: 'PATCH' });
    expect(returnRes.status).toBe(200);
    const returned = await returnRes.json();
    expect(returned.data.status).toBe('returned');
    expect(returned.data.displayStatus).toBe('Returned');
    expect(returned.data.returnDate).toBeTruthy();
    expect(returned.book.availableCopies).toBe(2);
    expect(returned.book.availabilityStatus).toBe('Available');

    // Double return -> 409
    const doubleReturnRes = await apiFetch(`/api/borrows/${borrowId}/return`, { method: 'PATCH' });
    expect(doubleReturnRes.status).toBe(409);

    // Re-borrowing after return succeeds
    const reborrowRes = await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({
        bookId: book._id.toString(),
        memberId: member._id.toString(),
      }),
    });
    expect(reborrowRes.status).toBe(201);
  });

  it('prevents borrowing out-of-stock books, inactive members, invalid IDs, past due dates, and unauthorized roles', async () => {
    const outBook = await Book.create({
      title: 'Zero Stock',
      author: 'Author',
      isbn: '9780735211292',
      category: 'Fiction',
      totalCopies: 1,
      availableCopies: 0,
    });
    const inStockBook = await Book.create({
      title: 'In Stock',
      author: 'Author',
      isbn: '9780135957059',
      category: 'Tech',
      totalCopies: 2,
      availableCopies: 2,
    });
    const activeMember = await Member.create({ name: 'Active', email: 'active@example.com', isActive: true });
    const inactiveMember = await Member.create({ name: 'Inactive', email: 'inactive@example.com', isActive: false });

    // No copies available -> 409
    expect((await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({ bookId: outBook._id.toString(), memberId: activeMember._id.toString() }),
    })).status).toBe(409);

    // Inactive member -> 403
    expect((await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({ bookId: inStockBook._id.toString(), memberId: inactiveMember._id.toString() }),
    })).status).toBe(403);

    // Invalid IDs & past due date -> 400
    expect((await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({ bookId: 'bad', memberId: 'bad' }),
    })).status).toBe(400);
    expect((await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({
        bookId: inStockBook._id.toString(),
        memberId: activeMember._id.toString(),
        dueDate: '2020-01-01',
      }),
    })).status).toBe(400);

    // Nonexistent book -> 404
    expect((await apiFetch('/api/borrows', {
      method: 'POST',
      body: JSON.stringify({
        bookId: '000000000000000000000000',
        memberId: activeMember._id.toString(),
      }),
    })).status).toBe(404);

    // Member role forbidden -> 403
    expect((await apiFetch('/api/borrows', {}, memberCookie)).status).toBe(403);
  });
});
