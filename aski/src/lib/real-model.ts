/**
 * Yapay zekâyla (FASHN model-create) bir kez üretilip uygulamaya gömülen gerçekçi mankenler.
 * Cinsiyete ve boy–kilo oranına (BMI) göre en yakın beden seçilir.
 */
import type { Gender } from '@/lib/types';

const PHOTOS = {
  'kadin-ince': require('../../assets/models/kadin-ince.jpg'),
  'kadin-orta': require('../../assets/models/kadin-orta.jpg'),
  'kadin-dolgun': require('../../assets/models/kadin-dolgun.jpg'),
  'erkek-ince': require('../../assets/models/erkek-ince.jpg'),
  'erkek-orta': require('../../assets/models/erkek-orta.jpg'),
  'erkek-iri': require('../../assets/models/erkek-iri.jpg'),
} as const;

export type RealModelId = keyof typeof PHOTOS;

export function realModelFor(gender: Gender, heightCm: number, weightKg: number): { id: RealModelId; source: number } {
  const bmi = weightKg / Math.pow(heightCm / 100, 2);
  const size = bmi < 20 ? 'ince' : bmi < 25.5 ? 'orta' : gender === 'erkek' ? 'iri' : 'dolgun';
  const id = `${gender === 'erkek' ? 'erkek' : 'kadin'}-${size}` as RealModelId;
  return { id, source: PHOTOS[id] };
}
