/**
 * Kıyafet fotoğrafını düzeltir: yatakta, koltukta ya da buruşuk çekilmiş bir fotoğrafı
 * ütülü, beyaz zeminli, askıda duran temiz bir ürün fotoğrafına çevirir (FASHN packshot).
 */
import { apiKey, errorResponse, isImage, runFashn } from '@/server/fashn';
import { jobResponse, startJob } from '@/server/jobs';

export function GET(request: Request) {
  return jobResponse(request);
}

// Kısa ve net talimat askıyı daha güvenilir getiriyor (uzun talimatta askı kayboluyordu).
const PROMPT =
  'Neatly ironed, wrinkle-free, hanging on a simple wooden hanger, front view, pure white background. ' +
  'If the item is shoes, a bag or jewelry, show it without a hanger on the pure white background instead. ' +
  'Keep the exact color, pattern and details.';

export async function POST(request: Request) {
  let body: { image?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad', message: 'Geçersiz istek.' }, { status: 400 });
  }
  if (!isImage(body.image)) return Response.json({ error: 'bad', message: 'Geçersiz fotoğraf.' }, { status: 400 });

  try {
    apiKey();
    const image = body.image;
    const id = startJob(async () => ({
      image: await runFashn('packshot', { product_image: image, prompt: PROMPT, aspect_ratio: '1:1', resolution: '1k', generation_mode: 'balanced' }),
    }));
    return Response.json({ id });
  } catch (e) {
    return errorResponse(e);
  }
}
