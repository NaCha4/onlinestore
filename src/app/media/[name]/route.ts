import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { UPLOAD_DIR } from '@/lib/db';

const TYPES: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  // 업로드할 때 만든 이름 형식만 허용한다 (경로 조작 방지).
  const m = /^[0-9a-f]{24}\.(jpg|png|webp)$/.exec(name);
  if (!m) return new Response('Not found', { status: 404 });
  try {
    const body = await readFile(join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(body), { headers: { 'Content-Type': TYPES[m[1]], 'Cache-Control': 'public, max-age=31536000, immutable' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
