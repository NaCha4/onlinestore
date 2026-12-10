import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getFarmer } from './data';

const COOKIE = 'fd_session';

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error('SESSION_SECRET이 없습니다. .env.example을 .env.local로 복사해 값을 채우세요.');
  return s;
}
const sign = (value: string) => createHmac('sha256', secret()).update(value).digest('hex');

export async function setSession(role: 'farmer' | 'admin', id: number) {
  const value = `${role}:${id}:${Date.now()}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 14,
  });
}
export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

async function read(): Promise<{ role: string; id: number } | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  const value = raw.slice(0, dot);
  const a = Buffer.from(raw.slice(dot + 1));
  const b = Buffer.from(sign(value));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [role, id, issued] = value.split(':');
  if (Date.now() - Number(issued) > 1000 * 60 * 60 * 24 * 14) return null;
  return { role, id: Number(id) };
}

export async function currentFarmer() {
  const s = await read();
  return s?.role === 'farmer' ? getFarmer(s.id) ?? null : null;
}
export async function requireFarmer() {
  const f = await currentFarmer();
  if (!f) redirect('/farmer/login');
  return f;
}
export async function isAdmin() {
  return (await read())?.role === 'admin';
}
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login');
}

/** 한 번만 보여 줄 안내 (예: 새로 발급한 농부 인증번호) */
export async function setFlash(text: string) {
  (await cookies()).set('fd_flash', text, { httpOnly: true, sameSite: 'lax', path: '/admin', maxAge: 120 });
}
export async function readFlash() {
  return (await cookies()).get('fd_flash')?.value ?? null;
}
