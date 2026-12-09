/// <reference types="node" />
/**
 * Sanal giydirme ara sunucusu.
 *
 * Uygulama bu adrese manken ve kıyafet fotoğraflarını yollar; sunucu FASHN API'sine
 * gider ve sonucu döndürür. FASHN anahtarı yalnızca burada, sunucu tarafında okunur
 * (FASHN_API_KEY ortam değişkeni, geliştirirken `.env.local` dosyasından gelir),
 * telefona hiç inmez.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://api.fashn.ai/v1';
const MODEL_IDS = ['kadin-ince', 'kadin-orta', 'kadin-dolgun', 'erkek-ince', 'erkek-orta', 'erkek-iri'];
const MAX_GARMENTS = 3;
const MAX_IMAGE_CHARS = 4_000_000; // ~3 MB'lık görsel

type FashnStatus = { id: string; status: string; output?: string[]; error?: { name?: string; message?: string } | null };

class TryOnError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 502
  ) {
    super(message);
  }
}

const isImage = (s: unknown): s is string => typeof s === 'string' && s.startsWith('data:image/') && s.length < MAX_IMAGE_CHARS;

async function fashn(key: string, path: string, body?: unknown): Promise<any> {
  const res = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) throw new TryOnError('key', 'FASHN anahtarı geçersiz.', 401);
  if (res.status === 429) throw new TryOnError('busy', 'Çok fazla istek var, biraz sonra tekrar dene.', 429);
  if (!res.ok || json?.error) {
    const msg = String(json?.message ?? json?.error ?? res.status);
    if (/credit/i.test(msg)) throw new TryOnError('credits', 'FASHN kredisi bitti.', 402);
    throw new TryOnError('fashn', `FASHN hatası: ${msg}`);
  }
  return json;
}

async function tryOnce(key: string, model: string, product: string): Promise<string> {
  const { id } = await fashn(key, '/run', {
    model_name: 'tryon-max',
    inputs: {
      model_image: model,
      product_image: product,
      resolution: '1k',
      generation_mode: 'balanced',
      output_format: 'jpeg',
      return_base64: true,
    },
  });
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2000));
    const s: FashnStatus = await fashn(key, `/status/${id}`);
    if (s.status === 'completed' && s.output?.[0]) {
      const out = s.output[0];
      return out.startsWith('data:') ? out : `data:image/jpeg;base64,${out}`;
    }
    if (s.status === 'failed' || s.status === 'canceled') {
      throw new TryOnError('fashn', s.error?.message ? `Giydirilemedi: ${s.error.message}` : 'Giydirilemedi.');
    }
  }
  throw new TryOnError('timeout', 'Giydirme çok uzun sürdü, tekrar dene.', 504);
}

export async function POST(request: Request) {
  const key = process.env.FASHN_API_KEY;
  if (!key) {
    return Response.json(
      { error: 'no-key', message: 'FASHN anahtarı ayarlı değil. BASLAT.bat seni anahtar için yönlendirir.' },
      { status: 503 }
    );
  }
  let body: { modelId?: unknown; garments?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad', message: 'Geçersiz istek.' }, { status: 400 });
  }
  const garments = Array.isArray(body.garments) ? body.garments : [];
  if (typeof body.modelId !== 'string' || !MODEL_IDS.includes(body.modelId)) {
    return Response.json({ error: 'bad', message: 'Geçersiz manken.' }, { status: 400 });
  }
  if (garments.length < 1 || garments.length > MAX_GARMENTS || !garments.every(isImage)) {
    return Response.json({ error: 'bad', message: 'Geçersiz fotoğraf.' }, { status: 400 });
  }

  try {
    // Parçalar sırayla giydirilir: önce alt, sonra üst, en son dış giyim.
    const file = await readFile(path.join(process.cwd(), 'assets', 'models', `${body.modelId}.jpg`));
    let current = `data:image/jpeg;base64,${file.toString('base64')}`;
    for (const g of garments) current = await tryOnce(key, current, g);
    return Response.json({ image: current });
  } catch (e) {
    const err = e instanceof TryOnError ? e : new TryOnError('network', 'FASHN sunucusuna ulaşılamadı.');
    return Response.json({ error: err.code, message: err.message }, { status: err.status });
  }
}
