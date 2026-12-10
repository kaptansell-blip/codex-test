/// <reference types="node" />
/**
 * Kredisiz kombin birleştirme: tek tek giydirilmiş kıyafetleri mankenin üstünde katman
 * katman birleştirir (bkz. src/server/compose.ts). FASHN'a gitmez, kredi harcamaz.
 * İstek: { modelId, ground?: alt parçanın giydirmesi, layers: [üst, dış giyim, ayakkabı…] }
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { composeLook, decodeBuffer, decodeDataUri } from '@/server/compose';
import { isImage } from '@/server/fashn';

const MODEL_IDS = ['kadin-ince', 'kadin-orta', 'kadin-dolgun', 'erkek-ince', 'erkek-orta', 'erkek-iri'];

export async function POST(request: Request) {
  let body: { modelId?: unknown; ground?: unknown; layers?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad', message: 'Geçersiz istek.' }, { status: 400 });
  }
  if (typeof body.modelId !== 'string' || !MODEL_IDS.includes(body.modelId)) {
    return Response.json({ error: 'bad', message: 'Geçersiz manken.' }, { status: 400 });
  }
  const layers = Array.isArray(body.layers) ? body.layers : [];
  if (layers.length > 3 || !layers.every(isImage) || (body.ground !== undefined && !isImage(body.ground))) {
    return Response.json({ error: 'bad', message: 'Geçersiz fotoğraf.' }, { status: 400 });
  }
  if (!layers.length && body.ground === undefined) {
    return Response.json({ error: 'bad', message: 'Birleştirilecek parça yok.' }, { status: 400 });
  }
  try {
    const base = decodeBuffer(await readFile(path.join(process.cwd(), 'assets', 'models', `${body.modelId}.jpg`)));
    const ground = body.ground !== undefined ? decodeDataUri(body.ground as string) : null;
    const imgs = (layers as string[]).map(decodeDataUri);
    if ((body.ground !== undefined && !ground) || imgs.some((x) => !x)) {
      return Response.json({ error: 'bad', message: 'Fotoğraf okunamadı.' }, { status: 400 });
    }
    return Response.json({ image: composeLook(base, ground, imgs as NonNullable<(typeof imgs)[number]>[]) });
  } catch (e) {
    console.warn('compose', e);
    return Response.json({ error: 'compose', message: 'Kombin birleştirilemedi.' }, { status: 500 });
  }
}
