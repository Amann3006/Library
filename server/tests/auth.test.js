import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearTestCollections, connectTestDB, teardownTestDB } from './helpers/testDb.js';
import app from '../src/app.js';
import { getEnv } from '../src/config/env.js';
import Book from '../src/models/Book.js';
import Member from '../src/models/Member.js';
import User from '../src/models/User.js';

const getCookiePair = (res) => {
  const raw = res.headers.get('set-cookie');
  return raw ? raw.split(';')[0] : '';
};

describe('Day 7: JWT Authentication, Cookies, Middleware & RBAC', () => {
  let server;
  let baseUrl;
  const { cookieName } = getEnv();

  beforeAll(async () => {
    await connectTestDB();
    await Promise.all([User.init(), Book.init(), Member.init()]);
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

  const postAuth = (path, body) =>
    fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  const createAndLogin = async ({ name, email, password = 'Password123', role = 'member', isActive = true }) => {
    const user = await User.create({ name, email, password, role, isActive });
    const token = jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
    return { user, cookie: `${cookieName}=${token}` };
  };

  describe('Signup Edge Cases', () => {
    it('registers a user with hashed password, HTTP-only cookie, defaults role to member, and never returns password', async () => {
      const res = await postAuth('/api/auth/signup', {
        name: '  Asha Verma  ',
        email: '  ASHA@EXAMPLE.COM  ',
        password: 'Password123',
        role: 'admin', // Must be ignored on public signup!
      });

      expect(res.status).toBe(201);
      const setCookie = res.headers.get('set-cookie') || '';
      expect(setCookie).toMatch(new RegExp(`${cookieName}=`));
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);

      const body = await res.json();
      expect(body.data.user.name).toBe('Asha Verma');
      expect(body.data.user.email).toBe('asha@example.com');
      expect(body.data.user.role).toBe('member');
      expect(body.data.user.password).toBeUndefined();
      expect(body.token).toBeUndefined();

      const stored = await User.findOne({ email: 'asha@example.com' }).select('+password');
      expect(stored.password).not.toBe('Password123');
      expect(stored.password.startsWith('$2')).toBe(true);
    });

    it('rejects empty fields, invalid email, very long name, weak password, and wrong types', async () => {
      expect((await postAuth('/api/auth/signup', { name: '', email: '', password: '' })).status).toBe(400);
      expect((await postAuth('/api/auth/signup', { name: 'Valid Name', email: 'bad-email', password: 'Password123' })).status).toBe(400);
      expect((await postAuth('/api/auth/signup', { name: 'N'.repeat(121), email: 'ok@example.com', password: 'Password123' })).status).toBe(400);
      expect((await postAuth('/api/auth/signup', { name: 'Valid Name', email: 'ok@example.com', password: 'weak' })).status).toBe(400);
      expect((await postAuth('/api/auth/signup', { name: 12345, email: ['a@b.com'], password: true })).status).toBe(400);
    });

    it('rejects duplicate email registration with 409', async () => {
      expect((await postAuth('/api/auth/signup', { name: 'User One', email: 'dup@example.com', password: 'Password123' })).status).toBe(201);
      const dupRes = await postAuth('/api/auth/signup', { name: 'User Two', email: 'DUP@EXAMPLE.COM', password: 'Password123' });
      expect(dupRes.status).toBe(409);
    });
  });

  describe('Login Edge Cases', () => {
    it('logs in valid user and rejects wrong password, nonexistent email, empty creds, malformed JSON, and inactive user', async () => {
      await User.create({ name: 'Active User', email: 'active@example.com', password: 'Password123' });
      await User.create({ name: 'Inactive User', email: 'inactive@example.com', password: 'Password123', isActive: false });

      const okRes = await postAuth('/api/auth/login', { email: 'active@example.com', password: 'Password123' });
      expect(okRes.status).toBe(200);
      expect(getCookiePair(okRes)).toMatch(new RegExp(`^${cookieName}=`));
      expect((await okRes.json()).data.user.password).toBeUndefined();

      expect((await postAuth('/api/auth/login', { email: 'active@example.com', password: 'WrongPassword1' })).status).toBe(401);
      expect((await postAuth('/api/auth/login', { email: 'missing@example.com', password: 'Password123' })).status).toBe(401);
      expect((await postAuth('/api/auth/login', { email: '', password: '' })).status).toBe(400);
      expect((await postAuth('/api/auth/login', { email: 'inactive@example.com', password: 'Password123' })).status).toBe(403);

      const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{broken json',
      });
      expect(badJsonRes.status).toBe(400);
    });
  });

  describe('JWT Cookie Middleware & Logout', () => {
    it('rejects missing, invalid, expired, and tampered JWT cookies with 401', async () => {
      const { user } = await createAndLogin({ name: 'JWT Tester', email: 'jwt@example.com' });

      // Missing cookie
      expect((await fetch(`${baseUrl}/api/auth/me`)).status).toBe(401);
      expect((await fetch(`${baseUrl}/api/books`)).status).toBe(401);

      // Invalid JWT
      expect((await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: `${cookieName}=not-a-jwt` } })).status).toBe(401);

      // Expired JWT
      const expired = jwt.sign({ sub: user._id.toString(), role: 'member' }, process.env.JWT_SECRET, {
        expiresIn: '-10s',
      });
      expect((await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: `${cookieName}=${expired}` } })).status).toBe(401);

      // Modified / wrong-secret JWT
      const forged = jwt.sign({ sub: user._id.toString(), role: 'admin' }, 'wrong_secret_key_here_123456', {
        expiresIn: '1h',
      });
      expect((await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: `${cookieName}=${forged}` } })).status).toBe(401);
    });

    it('accepts valid cookie on /api/auth/me and clears cookie on logout', async () => {
      await User.create({ name: 'Session User', email: 'session@example.com', password: 'Password123' });
      const loginRes = await postAuth('/api/auth/login', { email: 'session@example.com', password: 'Password123' });
      const cookie = getCookiePair(loginRes);

      const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
      expect(meRes.status).toBe(200);
      expect((await meRes.json()).data.user.email).toBe('session@example.com');

      const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST', headers: { Cookie: cookie } });
      expect(logoutRes.status).toBe(200);
      const clearedCookie = getCookiePair(logoutRes);
      expect(clearedCookie).toBe(`${cookieName}=`);

      const afterLogout = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: clearedCookie } });
      expect(afterLogout.status).toBe(401);
    });
  });

  describe('Role-Based Authorization (RBAC)', () => {
    const sampleBook = {
      title: 'Role Test Book',
      author: 'Auth Author',
      isbn: '978-0-59-651774-8',
      category: 'Security',
      totalCopies: 3,
      availableCopies: 3,
    };

    it('enforces member (read-only), librarian (no delete), and admin (full access)', async () => {
      const member = await createAndLogin({ name: 'Member', email: 'm@example.com', role: 'member' });
      const librarian = await createAndLogin({ name: 'Librarian', email: 'l@example.com', role: 'librarian' });
      const admin = await createAndLogin({ name: 'Admin', email: 'a@example.com', role: 'admin' });

      // Librarian can create a book
      const createRes = await fetch(`${baseUrl}/api/books`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: librarian.cookie },
        body: JSON.stringify(sampleBook),
      });
      expect(createRes.status).toBe(201);
      const bookId = (await createRes.json()).data._id;

      // Member can view books, but cannot add/update/delete or access /api/members
      expect((await fetch(`${baseUrl}/api/books`, { headers: { Cookie: member.cookie } })).status).toBe(200);
      expect((await fetch(`${baseUrl}/api/books`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: member.cookie },
        body: JSON.stringify({ ...sampleBook, isbn: '9780132350884' }),
      })).status).toBe(403);
      expect((await fetch(`${baseUrl}/api/books/${bookId}`, {
        method: 'DELETE',
        headers: { Cookie: member.cookie },
      })).status).toBe(403);
      expect((await fetch(`${baseUrl}/api/members`, { headers: { Cookie: member.cookie } })).status).toBe(403);

      // Librarian can update books & read members, but cannot delete books (admin-only)
      expect((await fetch(`${baseUrl}/api/books/${bookId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: librarian.cookie },
        body: JSON.stringify({ availableCopies: 2 }),
      })).status).toBe(200);
      expect((await fetch(`${baseUrl}/api/members`, { headers: { Cookie: librarian.cookie } })).status).toBe(200);
      expect((await fetch(`${baseUrl}/api/books/${bookId}`, {
        method: 'DELETE',
        headers: { Cookie: librarian.cookie },
      })).status).toBe(403);

      // Admin can delete books
      expect((await fetch(`${baseUrl}/api/books/${bookId}`, {
        method: 'DELETE',
        headers: { Cookie: admin.cookie },
      })).status).toBe(200);
    });
  });
});
