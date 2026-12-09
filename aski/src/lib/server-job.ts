/**
 * Bilgisayardaki ara sunucuda iş başlatır ve bitene kadar birkaç saniyede bir sorar.
 * (iPhone tek bir isteği ~60 sn'den uzun beklemediği için.)
 */
const UNREACHABLE = 'Bilgisayardaki Askı sunucusuna ulaşılamadı. BASLAT penceresi açık mı, telefon ve bilgisayar aynı Wi-Fi’da mı?';

async function request(url: string, init?: RequestInit) {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error(UNREACHABLE);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message ?? 'İşlem yapılamadı.');
  return json;
}

export async function runServerJob<T = Record<string, unknown>>(path: string, body: unknown, maxSeconds = 300): Promise<T> {
  const { id } = await request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!id) throw new Error('İşlem başlatılamadı.');
  const deadline = Date.now() + maxSeconds * 1000;
  let misses = 0;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2500));
    let s: any;
    try {
      s = await request(`${path}?id=${encodeURIComponent(id)}`);
      misses = 0;
    } catch (e) {
      // Wi-Fi'da kısa bir kopukluk işi bozmasın: birkaç kez daha dene.
      if (++misses >= 4) throw e;
      continue;
    }
    if (s.status === 'done') return s as T;
    if (s.status === 'failed') throw new Error(s.message ?? 'İşlem yapılamadı.');
  }
  throw new Error('İşlem çok uzun sürdü, tekrar dene.');
}
