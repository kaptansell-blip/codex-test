/**
 * Telefon tarafı giydirme.
 *
 * - Her kıyafet mankene yalnızca BİR KEZ, tek başına giydirilir (FASHN, 2 kredi).
 * - Kombinler bu tek parça giydirmelerinin bilgisayarda katman katman birleştirilmesiyle
 *   oluşur (alt → üst → dış giyim → ayakkabı): kredisiz, yaklaşık 1 saniye.
 * - Sonuçlar telefonda saklanır; aynı kombin tekrar istenirse anında gelir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { categoryOf } from '@/lib/garments';
import { deletePhoto, persistPhoto } from '@/lib/photos';
import type { RealModelId } from '@/lib/real-model';
import { runServerJob } from '@/lib/server-job';
import type { Category, Item } from '@/lib/types';

const CACHE_KEY = 'aski/tryon-cache-v2';
const CACHE_MAX = 500; // tüm kombinasyonları önceden hazırlamaya yetsin (~150 KB/fotoğraf)
const ORDER: Category[] = ['bottom', 'top', 'outer'];

/** Mankene giydirilebilen parçalar: fotoğrafı olan alt, üst ve dış giyim (bu sırayla). */
export function tryOnCandidates(items: Item[], withShoes = false): Item[] {
  const order: Category[] = withShoes ? [...ORDER, 'shoes'] : ORDER;
  return order.flatMap((c) => items.filter((i) => categoryOf(i.kind) === c && i.photoUri).slice(0, 1));
}

/** Bir parça giydirme 2 kredi; kredi başına yaklaşık 0,075 $. Parça başına ~15 sn. */
export const CREDITS_PER_PIECE = 2;
export const USD_PER_CREDIT = 0.075;
export const SECONDS_PER_PIECE = 15;

let memory: Record<string, string> | null = null;
async function cache() {
  if (!memory) {
    try {
      memory = JSON.parse((await AsyncStorage.getItem(CACHE_KEY)) ?? '{}');
    } catch {
      memory = {};
    }
  }
  return memory!;
}
function saveCache() {
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(memory ?? {})).catch(() => {});
}

/**
 * Yeşil kıyafetli giydirme mankeni olan mankenler. Bunlarda kıyafetler yeşil mankene giydirilir;
 * eski (beyaz tişörtlü mankene yapılmış) giydirmeler farklı anahtarda kalır, yeniden kullanılmaz.
 */
const GREEN_BASES = new Set<string>(['erkek-orta']);

/**
 * Manken + parçalar (+ fotoğrafı değişmiş parçaların sürümü). Fotoğrafı hiç değişmemiş
 * parçalarda eski biçim korunur, böylece önceki giydirmeler geçerli kalır.
 */
export const cacheKey = (modelId: RealModelId | string, pieces: Item[]) =>
  `${GREEN_BASES.has(modelId) ? `${modelId}~y` : modelId}|${pieces.map((p) => (p.photoRev ? `${p.id}~${p.photoRev}` : p.id)).join(',')}`;

/** Favoriler ve Geçmiş'te saklanan fotoğraflar: giydirme kaydı silinse de bunlar kullanılır. */
let saved: Record<string, string> = {};
export function setSavedTryOns(map: Record<string, string>) {
  saved = map;
}

function exists(uri: string) {
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export async function cachedTryOn(key: string): Promise<string | undefined> {
  const uri = (await cache())[key];
  if (uri && exists(uri)) return uri;
  const kept = saved[key];
  return kept && exists(kept) ? kept : undefined;
}

/** Parçanın mankene tek başına giydirilmiş hâlinin anahtarı. */
// Yeşil mankende ham giydirme (yeşil kalıntılı) ile temizlenmiş tek parça görüntüsü ayrı tutulur.
const singleKey = (modelId: RealModelId, item: Item) => cacheKey(modelId, [item]) + (GREEN_BASES.has(modelId) ? '#ham' : '');

/** Bu kombin için henüz mankene hiç giydirilmemiş parça sayısı (her parça bir kez giydirilir). */
export async function piecesToRender(modelId: RealModelId, pieces: Item[]) {
  if (await cachedTryOn(cacheKey(modelId, pieces))) return 0;
  let n = 0;
  for (const p of pieces) if (!(await cachedTryOn(singleKey(modelId, p)))) n++;
  return n;
}

async function toDataUri(uri: string, width: number) {
  const r = await manipulateAsync(uri, [{ resize: { width } }], { base64: true, compress: 0.9, format: SaveFormat.JPEG });
  return `data:image/jpeg;base64,${r.base64}`;
}

async function remember(key: string, image: string) {
  const c = await cache();
  const uri = await persistPhoto(image, 'tryon');
  if (c[key]) deletePhoto(c[key]);
  delete c[key];
  c[key] = uri;
  // En eskileri sil
  const keys = Object.keys(c);
  for (const k of keys.slice(0, Math.max(0, keys.length - CACHE_MAX))) {
    deletePhoto(c[k]);
    delete c[k];
  }
  saveCache();
  return uri;
}

/** Tek parçayı mankene giydirir (FASHN, 2 kredi). Zaten varsa kayıttan döner. */
export async function renderSingle(modelId: RealModelId, item: Item): Promise<string> {
  const key = singleKey(modelId, item);
  const hit = await cachedTryOn(key);
  if (hit) return hit;
  const garment = await toDataUri(item.photoUri!, 768);
  const { images } = await runServerJob<{ images?: string[] }>('/api/tryon', { modelId, garments: [garment] }, 150);
  if (!images?.[0]) throw new Error('Giydirme yapılamadı.');
  return remember(key, images[0]);
}

/**
 * Tek tek giydirilmiş parçaları bilgisayarda birleştirir (kredisiz, ~1 sn).
 * Parçalardan biri henüz giydirilmemişse undefined döner.
 */
export async function composeTryOn(modelId: RealModelId, pieces: Item[]): Promise<string | undefined> {
  const key = cacheKey(modelId, pieces);
  const hit = await cachedTryOn(key);
  if (hit) return hit;
  const singles: string[] = [];
  for (const p of pieces) {
    const s = await cachedTryOn(singleKey(modelId, p));
    if (!s) return undefined;
    singles.push(s);
  }
  // Yeşil mankende tek parça da birleştirmeden geçer: kalan yeşil tişört/pantolon normal hâline döner.
  if (pieces.length === 1 && !GREEN_BASES.has(modelId)) return singles[0];
  // Alt parça zemin olur; üst, dış giyim ve ayakkabı sırayla üstüne bindirilir.
  const hasGround = categoryOf(pieces[0].kind) === 'bottom';
  const uris = await Promise.all(singles.map((u) => toDataUri(u, 848)));
  let res: Response;
  try {
    res = await fetch('/api/compose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        modelId,
        ground: hasGround ? uris[0] : undefined,
        layers: hasGround ? uris.slice(1) : uris,
        types: (hasGround ? pieces.slice(1) : pieces).map((p) => categoryOf(p.kind)),
      }),
    });
  } catch {
    throw new Error('Bilgisayardaki Askı sunucusuna ulaşılamadı. BASLAT penceresi açık mı?');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.image) throw new Error(json.message ?? 'Kombin birleştirilemedi.');
  return remember(key, json.image);
}

/** Eksik parçaları tek tek giydirir, sonra kombini birleştirir. */
export async function realTryOn(modelId: RealModelId, pieces: Item[]): Promise<string> {
  for (const p of pieces) await renderSingle(modelId, p);
  const out = await composeTryOn(modelId, pieces);
  if (!out) throw new Error('Giydirme yapılamadı.');
  return out;
}

/** Mankene giydirilebilen tüm parçalar (her biri bir kez giydirilir). */
export function wardrobePieces(items: Item[], withShoes = false): Item[] {
  const order: Category[] = withShoes ? [...ORDER, 'shoes'] : ORDER;
  return order.flatMap((c) => items.filter((i) => categoryOf(i.kind) === c && i.photoUri && !i.cleaning));
}

/** Henüz mankene giydirilmemiş parçalar. */
export async function unrenderedPieces(modelId: RealModelId, pieces: Item[]): Promise<Item[]> {
  const out: Item[] = [];
  for (const p of pieces) if (!(await cachedTryOn(singleKey(modelId, p)))) out.push(p);
  return out;
}
