/**
 * Uzun süren işler (giydirme ~20 sn × parça sayısı) için basit iş kuyruğu.
 * iPhone bir isteği ~60 sn'den uzun beklemez; bu yüzden istek işi başlatıp hemen
 * bir iş numarası döner, telefon sonucu birkaç saniyede bir sorar.
 * İşler sunucu belleğinde tutulur (globalThis: kod yeniden yüklense de kaybolmaz).
 */
import { FashnError } from '@/server/fashn';

type Job = { status: 'running' | 'done' | 'failed'; result?: Record<string, unknown>; error?: { code: string; message: string; status: number }; at: number };

const store: Map<string, Job> = ((globalThis as any).__askiJobs ??= new Map());
const TTL = 15 * 60_000;

export function startJob(work: () => Promise<Record<string, unknown>>): string {
  const now = Date.now();
  for (const [k, j] of store) if (now - j.at > TTL) store.delete(k);
  const id = `${now.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const job: Job = { status: 'running', at: now };
  store.set(id, job);
  work()
    .then((result) => Object.assign(job, { status: 'done', result }))
    .catch((e) => {
      const err = e instanceof FashnError ? e : new FashnError('network', 'FASHN sunucusuna ulaşılamadı.');
      Object.assign(job, { status: 'failed', error: { code: err.code, message: err.message, status: err.status } });
    });
  return id;
}

export function jobResponse(request: Request): Response {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const job = store.get(id);
  if (!job) return Response.json({ error: 'gone', message: 'İş bulunamadı; BASLAT penceresi yeniden başlatılmış olabilir.' }, { status: 404 });
  if (job.status === 'running') return Response.json({ status: 'running' });
  if (job.status === 'failed') return Response.json({ status: 'failed', error: job.error!.code, message: job.error!.message });
  store.delete(id);
  return Response.json({ ...job.result, status: 'done' });
}
