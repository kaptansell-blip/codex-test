/// <reference types="node" />
/**
 * Sanal giydirme: manken fotoğrafı (sunucudaki assets/models) + kıyafet fotoğrafları
 * → FASHN tryon-max. Parçalar sırayla giydirilir: önce alt, sonra üst, en son dış giyim.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { apiKey, errorResponse, isImage, runFashn } from '@/server/fashn';
import { jobResponse, startJob } from '@/server/jobs';

export function GET(request: Request) {
  return jobResponse(request);
}

const MODEL_IDS = ['kadin-ince', 'kadin-orta', 'kadin-dolgun', 'erkek-ince', 'erkek-orta', 'erkek-iri'];
const MAX_GARMENTS = 3;

export async function POST(request: Request) {
  let body: { modelId?: unknown; garments?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad', message: 'Geçersiz istek.' }, { status: 400 });
  }
  if (typeof body.modelId !== 'string' || !MODEL_IDS.includes(body.modelId)) {
    return Response.json({ error: 'bad', message: 'Geçersiz manken.' }, { status: 400 });
  }
  const garments = Array.isArray(body.garments) ? body.garments : [];
  if (garments.length < 1 || garments.length > MAX_GARMENTS || !garments.every(isImage)) {
    return Response.json({ error: 'bad', message: 'Geçersiz fotoğraf.' }, { status: 400 });
  }

  try {
    apiKey();
    const file = await readFile(path.join(process.cwd(), 'assets', 'models', `${body.modelId}.jpg`));
    const start = `data:image/jpeg;base64,${file.toString('base64')}`;
    const id = startJob(async () => {
      let current = start;
      for (const g of garments as string[]) {
        current = await runFashn('tryon-max', { model_image: current, product_image: g, resolution: '1k', generation_mode: 'balanced' });
      }
      return current;
    });
    return Response.json({ id });
  } catch (e) {
    return errorResponse(e);
  }
}
