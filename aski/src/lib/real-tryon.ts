/**
 * Telefon tarafı: fotoğrafları küçültüp ara sunucuya (/api/tryon) yollar.
 * Aynı manken + aynı parçalar için sonucu saklar; tekrar istenirse kredi harcamaz.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Asset } from 'expo-asset';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { categoryOf } from '@/lib/garments';
import type { RealModelId } from '@/lib/real-model';
import type { Category, Item } from '@/lib/types';

const CACHE_KEY = 'aski/tryon-cache';
const CACHE_MAX = 10;
const ORDER: Category[] = ['bottom', 'top', 'outer'];

/** Gerçek mankende denenebilen parçalar: fotoğrafı olan alt, üst ve dış giyim. */
export function tryOnCandidates(items: Item[]): Item[] {
  return ORDER.flatMap((c) => items.filter((i) => categoryOf(i.kind) === c && i.photoUri).slice(0, 1));
}

/** Bir giydirme 2 kredi; kredi başına yaklaşık 0,075 $. */
export const CREDITS_PER_PIECE = 2;
export const USD_PER_CREDIT = 0.075;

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

export const cacheKey = (modelId: RealModelId, pieces: Item[]) => `${modelId}|${pieces.map((p) => p.id).join(',')}`;

export async function cachedTryOn(key: string): Promise<string | undefined> {
  return (await cache())[key];
}

async function toDataUri(uri: string, width: number) {
  const r = await manipulateAsync(uri, [{ resize: { width } }], { base64: true, compress: 0.85, format: SaveFormat.JPEG });
  return `data:image/jpeg;base64,${r.base64}`;
}

export async function realTryOn(model: { id: RealModelId; source: number }, pieces: Item[]): Promise<string> {
  const key = cacheKey(model.id, pieces);
  const hit = await cachedTryOn(key);
  if (hit) return hit;

  const asset = Asset.fromModule(model.source);
  await asset.downloadAsync();
  const modelUri = await toDataUri(asset.localUri ?? asset.uri, 768);
  const garments = await Promise.all(pieces.map((p) => toDataUri(p.photoUri!, 768)));

  let res: Response;
  try {
    res = await fetch('/api/tryon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelUri, garments }),
    });
  } catch {
    throw new Error('Bilgisayardaki Askı sunucusuna ulaşılamadı. BASLAT penceresi açık mı?');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.image) throw new Error(json.message ?? 'Giydirme yapılamadı.');

  const c = await cache();
  const keys = Object.keys(c);
  if (keys.length >= CACHE_MAX) delete c[keys[0]];
  c[key] = json.image;
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(c)).catch(() => {});
  return json.image;
}
