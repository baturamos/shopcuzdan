import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import { getSupabase } from './supabase.js';
import { HttpError } from './http.js';

export type UserRole = 'user' | 'vip' | 'moderator' | 'admin';

export interface SafeUser {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserRole;
  balance: number;
  pending_balance: number;
  reputation_score: number;
  vip_level: number;
  invite_code: string;
  invited_by: string | null;
  bank_holder_name: string | null;
  bank_name: string | null;
  bank_iban: string | null;
  shipping_address: string | null;
  status: 'active' | 'passive';
  created_at: string;
}

export const USER_PUBLIC_COLUMNS =
  'id, username, first_name, last_name, email, phone, role, balance, pending_balance, reputation_score, vip_level, invite_code, invited_by, bank_holder_name, bank_name, bank_iban, shipping_address, status, created_at';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 8) {
    throw new HttpError(500, 'Sunucu yapılandırması eksik (JWT_SECRET tanımlanmalıdır).');
  }
  return secret;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  let str = input.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4 !== 0) {
    str += '=';
  }
  return Buffer.from(str, 'base64').toString('utf8');
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(plain, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function signJwt(payload: { sub: string; username: string }, expiresInSec = 60 * 60 * 24 * 7): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      sub: payload.sub,
      username: payload.username,
      iat: now,
      exp: now + expiresInSec,
    })
  );
  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest();
  return `${header}.${body}.${base64UrlEncode(signature)}`;
}

export function verifyJwt(token: string): { sub: string; username: string; exp: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', getJwtSecret()).update(`${header}.${body}`).digest()
    );
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(body)) as {
      sub?: string;
      username?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.username || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: decoded.sub, username: decoded.username, exp: decoded.exp };
  } catch {
    return null;
  }
}

export function normalizeUser(row: Record<string, unknown>): SafeUser {
  const rawRole = String(row.role ?? 'user');
  const role: UserRole =
    rawRole === 'vip' || rawRole === 'moderator' || rawRole === 'admin' ? rawRole : 'user';
  return {
    id: String(row.id),
    username: String(row.username),
    first_name: row.first_name ? String(row.first_name) : '',
    last_name: row.last_name ? String(row.last_name) : '',
    email: row.email ? String(row.email) : '',
    phone: row.phone ? String(row.phone) : '',
    role,
    balance: Number(row.balance ?? 0),
    pending_balance: Number(row.pending_balance ?? 0),
    reputation_score: Number(row.reputation_score ?? 100),
    vip_level: Number(row.vip_level ?? 0),
    invite_code: String(row.invite_code ?? ''),
    invited_by: row.invited_by ? String(row.invited_by) : null,
    bank_holder_name: row.bank_holder_name ? String(row.bank_holder_name) : null,
    bank_name: row.bank_name ? String(row.bank_name) : null,
    bank_iban: row.bank_iban ? String(row.bank_iban) : null,
    shipping_address: row.shipping_address ? String(row.shipping_address) : null,
    status: row.status === 'passive' ? 'passive' : 'active',
    created_at: String(row.created_at),
  };
}

export async function requireUser(req: VercelRequest): Promise<SafeUser> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new HttpError(401, 'Oturum açmanız gerekiyor.');
  }
  const token = authHeader.slice(7).trim();
  const decoded = verifyJwt(token);
  if (!decoded) {
    throw new HttpError(401, 'Oturum süresi dolmuş veya geçersiz. Lütfen tekrar giriş yapın.');
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('users')
    .select(USER_PUBLIC_COLUMNS)
    .eq('id', decoded.sub)
    .maybeSingle();

  if (error) {
    throw new HttpError(500, 'Kullanıcı bilgileri doğrulanamadı.');
  }
  if (!data) {
    throw new HttpError(401, 'Kullanıcı hesabı bulunamadı.');
  }
  if (data.status !== 'active') {
    throw new HttpError(403, 'Hesabınız pasif durumdadır. Lütfen müşteri hizmetleriyle iletişime geçin.');
  }

  return normalizeUser(data as unknown as Record<string, unknown>);
}

export function verifyAdminPassword(candidate: string | undefined): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !candidate) return false;
  const expectedHash = crypto.createHash('sha256').update(expected, 'utf8').digest();
  const candidateHash = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  return crypto.timingSafeEqual(expectedHash, candidateHash);
}

export function requireAdmin(req: VercelRequest): void {
  const headerVal = req.headers['x-admin-password'];
  const password = Array.isArray(headerVal) ? headerVal[0] : headerVal;
  if (!verifyAdminPassword(password)) {
    throw new HttpError(401, 'Yetkisiz yönetici erişimi.');
  }
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export function generateOrderNo(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const rand = crypto.randomInt(1000, 9999);
  return `${stamp}${rand}`;
}
