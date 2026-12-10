/// <reference types="node" />
/**
 * FASHN API'sine sunucu tarafından erişim. Yalnızca src/app/api altındaki dosyalar
 * kullanır; anahtar (FASHN_API_KEY) telefona hiç inmez.
 */
const BASE = 'https://api.fashn.ai/v1';
const MAX_IMAGE_CHARS = 6_000_000; // ~4,5 MB'lık görsel

export class FashnError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 502
  ) {
    super(message);
  }
}

export const isImage = (s: unknown): s is string =>
  typeof s === 'string' && s.startsWith('data:image/') && s.length < MAX_IMAGE_CHARS;

export function apiKey(): string {
  const key = process.env.FASHN_API_KEY;
  if (!key) throw new FashnError('no-key', 'FASHN anahtarı ayarlı değil. BASLAT.bat seni anahtar için yönlendirir.', 503);
  return key;
}

async function call(key: string, path: string, body?: unknown): Promise<any> {
  const res = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) throw new FashnError('key', 'FASHN anahtarı geçersiz.', 401);
  // Kredi bitince FASHN 429 da döndürebiliyor; bu yüzden önce kredi hatasına bak.
  if (/credit/i.test(`${json?.error ?? ''} ${json?.message ?? ''}`)) {
    throw new FashnError('credits', 'FASHN kredin bitti. fashn.ai hesabından kredi yükleyince tekrar dene.', 402);
  }
  if (res.status === 429) throw new FashnError('busy', 'Çok fazla istek var, biraz sonra tekrar dene.', 429);
  if (!res.ok || json?.error) {
    const msg = String(json?.message ?? json?.error ?? res.status);
        throw new FashnError('fashn', `FASHN hatası: ${msg}`);
  }
  return json;
}

/** Bir FASHN işini başlatır, bitene kadar bekler, sonucu data URI olarak döndürür. */
export async function runFashn(model: string, inputs: Record<string, unknown>): Promise<string> {
  const key = apiKey();
  const { id } = await call(key, '/run', { model_name: model, inputs: { ...inputs, output_format: 'jpeg', return_base64: true } });
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2000));
    const s = await call(key, `/status/${id}`);
    if (s.status === 'completed' && s.output?.[0]) {
      const out: string = s.output[0];
      return out.startsWith('data:') ? out : `data:image/jpeg;base64,${out}`;
    }
    if (s.status === 'failed' || s.status === 'canceled') {
      throw new FashnError('fashn', s.error?.message ? `İşlem yapılamadı: ${s.error.message}` : 'İşlem yapılamadı.');
    }
  }
  throw new FashnError('timeout', 'İşlem çok uzun sürdü, tekrar dene.', 504);
}

export function errorResponse(e: unknown) {
  const err = e instanceof FashnError ? e : new FashnError('network', 'FASHN sunucusuna ulaşılamadı.');
  return Response.json({ error: err.code, message: err.message }, { status: err.status });
}

/** FASHN hesabındaki kalan kredi. */
export async function fashnCredits(): Promise<number> {
  const json = await call(apiKey(), '/credits');
  return Number(json?.credits?.total ?? 0);
}
