/// <reference types="node" />
/**
 * Kıyafet fotoğrafından türü, rengi, kalınlığı ve şıklığı tahmin eder.
 * - Renk her zaman ücretsiz olarak piksellerden bulunur (dominant-color).
 * - ANTHROPIC_API_KEY varsa Claude fotoğrafa bakıp türü, adı vb. de doldurur.
 * Anahtar yalnızca bilgisayardaki sunucuda durur, telefona inmez.
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

import { dominantColor } from '@/server/dominant-color';
import { isImage } from '@/server/fashn';

const KINDS = [
  'tshirt', 'shirt', 'sweater', 'pants', 'skirt', 'coat', 'jacket',
  'shoes', 'boots', 'belt', 'hat', 'earring', 'necklace', 'watch', 'bag',
] as const;

const COLOR_IDS = [
  'beyaz', 'krem', 'bej', 'camel', 'taba', 'kahve', 'gri', 'antrasit', 'siyah', 'lacivert', 'denim',
  'acikmavi', 'adacayi', 'haki', 'zumrut', 'bordo', 'kirmizi', 'pudra', 'hardal', 'murdum', 'altin', 'gumus', 'inci',
] as const;

const Result = z.object({
  garment: z.boolean(),
  kind: z.enum(KINDS),
  color: z.enum(COLOR_IDS),
  warmth: z.number().int(),
  formality: z.number().int(),
  long: z.boolean(),
  sporty: z.boolean(),
  name: z.string(),
});

const PROMPT = `Bu fotoğraftaki tek kıyafeti ya da aksesuarı bir gardırop uygulaması için sınıflandır.
- garment: fotoğrafta bir kıyafet/ayakkabı/aksesuar yoksa false.
- kind: tshirt (tişört, bluz, atlet), shirt (gömlek), sweater (kazak, hırka, sweatshirt), pants (pantolon, jean, şort, tayt, eşofman altı), skirt (etek), coat (kaban, mont, parka, trençkot), jacket (ceket, blazer, deri ceket), shoes (ayakkabı, sneaker, sandalet), boots (bot, çizme), belt, hat, earring, necklace, watch, bag.
  Elbise/tulum için en yakın üst parçayı seç (genellikle tshirt).
- color: kıyafetin baskın rengine en yakın id. Renkler: beyaz #FBFAF7, krem #EFE6D6, bej #D9C7A6, camel #C19A6B, taba #9C6B4E, kahve #6B4430, gri #8A8D91, antrasit #3A3B3F, siyah #232326, lacivert #25304A, denim #3B4F70 (kot mavisi), acikmavi #C9D6E6, adacayi #A9B7A0, haki #6B6B47, zumrut #1F5C4A, bordo #6E2335, kirmizi #B0302E, pudra #E8C4C4, hardal #C9A227, murdum #5C2140, altin, gumus, inci (yalnızca takılar için).
- warmth: 1 ince/yazlık, 2 orta, 3 kalın/kışlık.
- formality: 1 günlük, 2 smart/ofis, 3 şık/resmi.
- long: üstlerde uzun kol, altlarda uzun boy ise true (diğerlerinde true).
- sporty: spor giyim ise true (eşofman, tayt, spor ayakkabı, forma).
- name: 2-4 kelimelik kısa Türkçe ad, ör. "Bordo örgü kazak", "Açık mavi jean".`;

let client: Anthropic | null = null;

export async function POST(request: Request) {
  let body: { image?: unknown; colorOnly?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad', message: 'Geçersiz istek.' }, { status: 400 });
  }
  if (!isImage(body.image)) return Response.json({ error: 'bad', message: 'Geçersiz fotoğraf.' }, { status: 400 });

  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/s.exec(body.image);
  if (!match) return Response.json({ error: 'bad', message: 'Desteklenmeyen fotoğraf biçimi.' }, { status: 400 });
  const mediaType = match[1] as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

  // Ücretsiz renk tahmini; Claude yoksa ya da hata verirse bununla yetinilir.
  const color = dominantColor(body.image);
  const colorOnly = (note?: string) => Response.json({ ai: false, color, note });
  if (!process.env.ANTHROPIC_API_KEY || body.colorOnly === true) return colorOnly();

  client ??= new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      output_config: { effort: 'low', format: betaZodOutputFormat(Result) },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: match[2] } },
            { type: 'text', text: PROMPT },
          ],
        },
      ],
    });
    if (response.stop_reason === 'refusal' || !response.parsed_output) return colorOnly('Fotoğraf tanınamadı.');
    const r = response.parsed_output;
    if (!r.garment) return colorOnly('Fotoğrafta kıyafet göremedim.');
    const clamp = (n: number) => Math.min(3, Math.max(1, Math.round(n))) as 1 | 2 | 3;
    return Response.json({
      ai: true,
      kind: r.kind,
      color: r.color,
      warmth: clamp(r.warmth),
      formality: clamp(r.formality),
      long: r.long,
      sporty: r.sporty,
      name: r.name.trim().slice(0, 40),
    });
  } catch (e) {
    // Tanıma çalışmazsa kayıt yine de sürer: yalnızca rengi döndür, nedenini not et.
    if (e instanceof Anthropic.AuthenticationError) return colorOnly('Claude anahtarı geçersiz.');
    if (e instanceof Anthropic.RateLimitError) return colorOnly('Tanıma meşgul, türü elle seç.');
    if (e instanceof Anthropic.APIError) {
      console.warn('classify', e.status, e.message);
      return colorOnly(/credit|billing/i.test(e.message) ? 'Claude bakiyesi bitti.' : 'Tanıma şu an yapılamadı.');
    }
    console.warn('classify', e);
    return colorOnly('Tanıma şu an yapılamadı.');
  }
}
