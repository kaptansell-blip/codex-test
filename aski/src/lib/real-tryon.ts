/**
 * Telefon tarafı giydirme.
 *
 * - Parçalar sırayla giydirilir: alt → üst → dış giyim.
 * - Her ara adım (yalnız alt, alt + üst, …) telefonda dosya olarak saklanır. Sadece üst ya da
 *   dış giyim değişirse giydirme kayıtlı ara adımdan devam eder: daha az bekleme, daha az kredi.
 * - Aynı manken + aynı parçalar tekrar istenirse anında gelir.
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
 * Manken + parçalar (+ fotoğrafı değişmiş parçaların sürümü). Fotoğrafı hiç değişmemiş
 * parçalarda eski biçim korunur, böylece önceki giydirmeler geçerli kalır.
 */
export const cacheKey = (modelId: RealModelId | string, pieces: Item[]) =>
  `${modelId}|${pieces.map((p) => (p.photoRev ? `${p.id}~${p.photoRev}` : p.id)).join(',')}`;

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

/** Kayıtlı en uzun ara adım: kaç parça hazır, o adımın fotoğrafı. */
async function bestPrefix(modelId: RealModelId, pieces: Item[]) {
  for (let i = pieces.length; i > 0; i--) {
    const hit = await cachedTryOn(cacheKey(modelId, pieces.slice(0, i)));
    if (hit) return { done: i, uri: hit };
  }
  return { done: 0, uri: undefined as string | undefined };
}

/** Bu kombin için henüz giydirilmemiş parça sayısı (kredi ve süre tahmini için). */
export async function piecesToRender(modelId: RealModelId, pieces: Item[]) {
  return pieces.length - (await bestPrefix(modelId, pieces)).done;
}

async function toDataUri(uri: string, width: number) {
  const r = await manipulateAsync(uri, [{ resize: { width } }], { base64: true, compress: 0.85, format: SaveFormat.JPEG });
  return `data:image/jpeg;base64,${r.base64}`;
}

export async function realTryOn(modelId: RealModelId, pieces: Item[]): Promise<string> {
  const { done, uri } = await bestPrefix(modelId, pieces);
  if (done === pieces.length && uri) return uri;

  const rest = pieces.slice(done);
  const garments = await Promise.all(rest.map((p) => toDataUri(p.photoUri!, 768)));
  const start = uri ? await toDataUri(uri, 832) : undefined;

  const { images } = await runServerJob<{ images?: string[] }>(
    '/api/tryon',
    { modelId, garments, ...(start ? { start } : {}) },
    60 + rest.length * 90
  );
  if (!images?.length) throw new Error('Giydirme yapılamadı.');

  const c = await cache();
  let last = '';
  for (let j = 0; j < images.length; j++) {
    last = await persistPhoto(images[j], 'tryon');
    const key = cacheKey(modelId, pieces.slice(0, done + j + 1));
    if (c[key]) deletePhoto(c[key]);
    delete c[key];
    c[key] = last;
  }
  // En eskileri sil
  const keys = Object.keys(c);
  for (const k of keys.slice(0, Math.max(0, keys.length - CACHE_MAX))) {
    deletePhoto(c[k]);
    delete c[k];
  }
  saveCache();
  return last;
}

/**
 * Gardıroptaki tüm kombinasyonlar: her alt × her üst × her dış giyim (× ayakkabı).
 * Dış giyimsiz (ve ayakkabısız) hâller ara adım olarak zaten oluştuğu için ayrıca sayılmaz.
 */
export function allCombos(items: Item[], withShoes = false): Item[][] {
  const order: Category[] = withShoes ? [...ORDER, 'shoes'] : ORDER;
  const groups = order
    .map((c) => items.filter((i) => categoryOf(i.kind) === c && i.photoUri && !i.cleaning))
    .filter((g) => g.length > 0);
  if (!groups.length) return [];
  return groups.reduce<Item[][]>((acc, g) => acc.flatMap((combo) => g.map((it) => [...combo, it])), [[]]);
}

/** Bu kombinlerin giydirilmemiş adımları (ortak ara adımlar bir kez sayılır). */
export async function missingSteps(modelId: RealModelId, combos: Item[][]): Promise<number> {
  const keys = new Set<string>();
  for (const combo of combos) for (let i = 1; i <= combo.length; i++) keys.add(cacheKey(modelId, combo.slice(0, i)));
  let missing = 0;
  for (const k of keys) if (!(await cachedTryOn(k))) missing++;
  return missing;
}
