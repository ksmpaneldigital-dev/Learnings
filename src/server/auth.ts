import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { PublicUser, UserRecord, UserRole } from '../types.ts';

const JWT_SECRET =
  process.env.JWT_SECRET ||
  crypto.createHash('sha256').update(process.env.APP_URL || 'kiksma-learning-dev-secret-2026').digest('hex');

const ACCESS_TTL_SEC = 60 * 60 * 6; // 6 hours
const REFRESH_TTL_SEC = 60 * 60 * 24 * 14; // 14 days

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
  type: 'access' | 'refresh';
  jti: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signToken(payload: Omit<AuthTokenPayload, 'exp' | 'jti'>, ttlSec: number): { token: string; jti: string } {
  const jti = crypto.randomUUID();
  const fullPayload: AuthTokenPayload = {
    ...payload,
    jti,
    exp: Math.floor(Date.now() / 1000) + ttlSec,
  };
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = base64UrlEncode(crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest());
  return { token: `${header}.${body}.${sig}`, jti };
}

export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = base64UrlEncode(crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest());
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(body)) as AuthTokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function issueTokenPair(user: UserRecord): { accessToken: string; refreshToken: string; refreshJti: string } {
  const access = signToken({ sub: user.id, role: user.role, email: user.email, type: 'access' }, ACCESS_TTL_SEC);
  const refresh = signToken({ sub: user.id, role: user.role, email: user.email, type: 'refresh' }, REFRESH_TTL_SEC);
  return {
    accessToken: access.token,
    refreshToken: refresh.token,
    refreshJti: refresh.jti,
  };
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    nameKm: user.nameKm,
    nameEn: user.nameEn,
    avatarUrl: user.avatarUrl,
    studentId: user.studentId,
    grade: user.grade,
    school: user.school,
    totalPoints: user.totalPoints,
    dailyGoalMinutes: user.dailyGoalMinutes,
  };
}

export interface AuthedRequest extends Request {
  auth?: AuthTokenPayload;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload || payload.type !== 'access') {
    res.status(401).json({ error: 'Invalid or expired access token' });
    return;
  }
  req.auth = payload;
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!allowedRoles.includes(req.auth.role)) {
      res.status(403).json({ error: `Forbidden: requires role ${allowedRoles.join(' or ')}` });
      return;
    }
    next();
  };
}

// Simple in-memory rate limiter for auth and AI endpoints
const rateBuckets = new Map<string, number[]>();

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (hits.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please slow down and try again shortly.' });
      return;
    }
    hits.push(now);
    rateBuckets.set(key, hits);
    next();
  };
}
