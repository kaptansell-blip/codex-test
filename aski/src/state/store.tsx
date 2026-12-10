import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { categoryOf } from '@/lib/garments';
import { colorInfo } from '@/lib/colors';
import { cleanGarmentPhoto, deletePhoto, guessGarment, persistPhoto } from '@/lib/photos';
import { realModelFor, type RealModelId } from '@/lib/real-model';
import { cachedTryOn, cacheKey, realTryOn, setSavedTryOns, tryOnCandidates } from '@/lib/real-tryon';
import type { DayForecast, Item, Profile, SavedLook, WearRecord, Weather } from '@/lib/types';
import { fetchWeather, SAMPLE_WEATHER, sampleForecast } from '@/lib/weather';

const KEY = 'aski/v1';

export type Feedback = { key: string; liked: boolean; at: string };

type Persisted = {
  items: Item[];
  profile: Profile;
  history: WearRecord[];
  feedback: Feedback[];
  looks: SavedLook[];
};

const DEFAULT_PROFILE: Profile = {
  heightCm: 168,
  weightKg: 62,
  gender: 'kadin',
  tone: 'sicak',
  styles: ['klasik', 'minimal'],
  closetMaterial: 'ceviz',
};

const INITIAL: Persisted = { items: [], profile: DEFAULT_PROFILE, history: [], feedback: [], looks: [] };
const MAX_HISTORY_LOOKS = 60;

/** Fotoğraf değiştiyse sürümü artır (eski giydirmeler artık bu parçaya ait sayılmaz). */
function withPatch(i: Item, patch: Partial<Item>): Item {
  const next = { ...i, ...patch };
  if (patch.photoUri && patch.photoUri !== i.photoUri) next.photoRev = (i.photoRev ?? 0) + 1;
  return next;
}

type Store = Persisted & {
  ready: boolean;
  weather: Weather;
  forecast: DayForecast[];
  addItem: (item: Item) => void;
  removeItem: (id: string) => void;
  updateItem: (id: string, patch: Partial<Item>) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  markWorn: (itemIds: string[]) => void;
  giveFeedback: (key: string, liked: boolean) => void;
  resetAll: () => void;
  /** Mankende denenen parçalar (kaydedilmez) */
  tryOn: string[];
  toggleTryOn: (id: string) => void;
  clearTryOn: () => void;
  /** Arka planda giydirilen kombinler: anahtar → 'running' ya da hata mesajı */
  renders: Record<string, RenderState>;
  /** Yeni bir giydirme bitince artar; ekranlar kayıttan yeniden okur */
  renderVersion: number;
  /** Kombini arka planda giydirmeye başlar (kuyruk: sırayla) */
  renderTryOn: (modelId: RealModelId, pieces: Item[]) => void;
  /** Sırada bekleyen giydirmeleri iptal eder (çalışan bitince durur) */
  cancelRenders: () => void;
  /** Giydirilmiş kombini favorilere / geçmişe kaydeder */
  saveLook: (look: { itemIds: string[]; modelId: string; key: string; image: string }, mark: 'favorite' | 'worn') => Promise<void>;
  setFavorite: (id: string, favorite: boolean) => void;
  removeLook: (id: string) => void;
  /** Mankende deneme seçimini verilen parçalarla değiştirir */
  setTryOnIds: (ids: string[]) => void;
};

export type RenderState = 'queued' | 'running' | { error: string };

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Persisted>(INITIAL);
  const [ready, setReady] = useState(false);
  const [weather, setWeather] = useState<Weather>(SAMPLE_WEATHER);
  const [forecast, setForecast] = useState<DayForecast[]>(() => sampleForecast(new Date()));

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Persisted>;
          // Yalnızca fotoğrafı olan gerçek kıyafetler kalır (eski örnek/çizim parçalar atılır).
          const items = (parsed.items ?? []).filter((i) => !!i.photoUri);
          // Eski kayıtlı kombinlere giydirme anahtarı ekle (o zamanki biçim: manken|parçalar).
          const looks = (parsed.looks ?? []).map((l) => (l.key ? l : { ...l, key: `${l.modelId}|${l.itemIds.join(',')}` }));
          setData({ ...INITIAL, ...parsed, items, looks, profile: { ...DEFAULT_PROFILE, ...parsed.profile } });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
    fetchWeather()
      .then((w) => {
        setWeather(w.now);
        setForecast(w.days);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [data, ready]);

  // Geri çağrılarda en güncel veriyi okumak için.
  const dataRef = useRef(data);
  dataRef.current = data;

  const addItem = useCallback((item: Item) => setData((d) => ({ ...d, items: [item, ...d.items] })), []);
  const updateItem = useCallback(
    (id: string, patch: Partial<Item>) =>
      setData((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? withPatch(i, patch) : i)) })),
    []
  );
  const removeItem = useCallback((id: string) => setData((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) })), []);
  const updateProfile = useCallback(
    (patch: Partial<Profile>) => setData((d) => ({ ...d, profile: { ...d.profile, ...patch } })),
    []
  );
  const saveLook = useCallback(
    async (look: { itemIds: string[]; modelId: string; key: string; image: string }, mark: 'favorite' | 'worn') => {
      const now = new Date().toISOString();
      const find = (looks: SavedLook[]) => looks.find((l) => l.key === look.key);
      const existing = find(dataRef.current.looks);
      if (existing) {
        const id = existing.id;
        setData((d) => ({ ...d, looks: d.looks.map((l) => (l.id === id ? { ...l, [mark]: true, date: now } : l)) }));
        return;
      }
      // Giydirme önbelleği dolunca silinebilir; bu yüzden fotoğrafın kendi kopyası saklanır.
      const imageUri = await persistPhoto(look.image, 'looks');
      const entry: SavedLook = {
        id: `l-${Date.now()}`,
        itemIds: look.itemIds,
        modelId: look.modelId,
        key: look.key,
        imageUri,
        date: now,
        favorite: mark === 'favorite',
        worn: mark === 'worn',
      };
      setData((d) => {
        const dup = find(d.looks); // bu arada aynısı kaydedildiyse onu güncelle
        if (dup) {
          deletePhoto(imageUri);
          return { ...d, looks: d.looks.map((l) => (l.id === dup.id ? { ...l, [mark]: true, date: now } : l)) };
        }
        const looks = [entry, ...d.looks];
        // Favori olmayan eski geçmiş kayıtları sınırla.
        const old = looks.filter((l) => !l.favorite).slice(MAX_HISTORY_LOOKS);
        old.forEach((l) => deletePhoto(l.imageUri));
        return { ...d, looks: looks.filter((l) => !old.includes(l)) };
      });
    },
    []
  );
  const setFavorite = useCallback((id: string, favorite: boolean) => {
    setData((d) => {
      const look = d.looks.find((l) => l.id === id);
      if (!look) return d;
      // Ne favori ne de giyilmiş kalan kayıt tamamen silinir.
      if (!favorite && !look.worn) {
        deletePhoto(look.imageUri);
        return { ...d, looks: d.looks.filter((l) => l.id !== id) };
      }
      return { ...d, looks: d.looks.map((l) => (l.id === id ? { ...l, favorite } : l)) };
    });
  }, []);
  const removeLook = useCallback((id: string) => {
    setData((d) => {
      const look = d.looks.find((l) => l.id === id);
      if (look) deletePhoto(look.imageUri);
      return { ...d, looks: d.looks.filter((l) => l.id !== id) };
    });
  }, []);

  const markWorn = useCallback(
    (itemIds: string[]) => {
      const date = new Date().toISOString().slice(0, 10);
      setData((d) => ({ ...d, history: [...d.history.filter((h) => h.date !== date), { date, itemIds }] }));
      // Bu kombin mankene giydirildiyse fotoğrafını geçmişe ekle.
      const { profile, items } = dataRef.current;
      const model = realModelFor(profile.gender, profile.heightCm, profile.weightKg);
      const pieces = tryOnCandidates(items.filter((i) => itemIds.includes(i.id)), profile.tryOnShoes);
      if (!pieces.length) return;
      const key = cacheKey(model.id, pieces);
      cachedTryOn(key).then((image) => {
        if (image) saveLook({ itemIds: pieces.map((i) => i.id), modelId: model.id, key, image }, 'worn').catch(() => {});
      });
    },
    [saveLook]
  );
  const giveFeedback = useCallback(
    (key: string, liked: boolean) =>
      setData((d) => ({
        ...d,
        feedback: [...d.feedback.filter((f) => f.key !== key), { key, liked, at: new Date().toISOString() }],
      })),
    []
  );
  const resetAll = useCallback(() => setData(INITIAL), []);

  const [tryOn, setTryOn] = useState<string[]>([]);
  const toggleTryOn = useCallback(
    (id: string) =>
      setTryOn((cur) => {
        if (cur.includes(id)) return cur.filter((x) => x !== id);
        const kindOf = (x: string) => data.items.find((i) => i.id === x)?.kind;
        const it = data.items.find((i) => i.id === id);
        if (!it) return cur;
        const cat = categoryOf(it.kind);
        // Aynı kategoriden tek parça giyilir (aksesuarlar hariç: onlardan aynı türden tek)
        const keep = cur.filter((x) => {
          const k = kindOf(x);
          if (!k) return false;
          return cat === 'accessory' ? k !== it.kind : categoryOf(k) !== cat;
        });
        return [...keep, id];
      }),
    [data.items]
  );
  const clearTryOn = useCallback(() => setTryOn([]), []);
  const setTryOnIds = useCallback((ids: string[]) => setTryOn(ids), []);

  // --- Arka planda fotoğraf düzeltme: "cleaning" işaretli parçalar ikişer ikişer işlenir.
  const cleaningNow = useRef(new Set<string>());
  useEffect(() => {
    if (!ready) return;
    const waiting = data.items.filter((i) => i.cleaning && i.photoUri && !cleaningNow.current.has(i.id));
    for (const it of waiting.slice(0, Math.max(0, 2 - cleaningNow.current.size))) {
      cleaningNow.current.add(it.id);
      const original = it.photoUri!;
      cleanGarmentPhoto(original)
        .then(async (img) => {
          const uri = await persistPhoto(img);
          // Rengi otomatik bulduysak temiz (beyaz zeminli) fotoğrafta bir kez daha bak: daha isabetli.
          const color = it.autoColor ? await guessGarment(uri, true).then((g) => g.color, () => null) : null;
          return { photoUri: uri, cleaning: undefined, cleanError: undefined, recolor: color };
        })
        .catch((e) => ({ cleaning: undefined, cleanError: e instanceof Error ? e.message : 'Fotoğraf düzeltilemedi.', recolor: null }))
        .then(({ recolor, ...patch }) => {
          cleaningNow.current.delete(it.id);
          setData((d) => ({
            ...d,
            items: d.items.map((i) => {
              if (i.id !== it.id) return i;
              // Bu arada yeni fotoğraf seçildiyse eski sonucu atla; yenisi sırayla işlenecek.
              if (i.photoUri !== original) return { ...i };
              const next: Item = withPatch(i, patch);
              // Kullanıcı bu arada rengi elle değiştirdiyse (autoColor kalkmış olur) dokunma.
              if (recolor && i.autoColor) {
                const oldName = colorInfo(i.color).name;
                if (recolor !== i.color && i.name.startsWith(oldName)) next.name = colorInfo(recolor).name + i.name.slice(oldName.length);
                next.color = recolor;
                next.autoColor = undefined;
              }
              return next;
            }),
          }));
        });
    }
  }, [data.items, ready]);

  // --- Arka planda giydirme: sırayla çalışan kuyruk (aynı alt/üst ara adımları yeniden kullanılsın).
  const [renders, setRenders] = useState<Record<string, RenderState>>({});
  const [renderVersion, setRenderVersion] = useState(0);
  // Favori/Geçmiş fotoğrafları da giydirme kaydı gibi kullanılsın (kredisiz tekrar gösterim).
  useEffect(() => {
    setSavedTryOns(Object.fromEntries(data.looks.filter((l) => l.key).map((l) => [l.key!, l.imageUri])));
    setRenderVersion((v) => v + 1);
  }, [data.looks]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const inQueue = useRef(new Set<string>());
  const cancelled = useRef(new Set<string>());
  const cancelRenders = useCallback(() => {
    setRenders((r) => {
      const rest: Record<string, RenderState> = {};
      for (const [k, v] of Object.entries(r)) {
        if (v === 'queued') cancelled.current.add(k);
        else rest[k] = v;
      }
      return rest;
    });
  }, []);
  const renderTryOn = useCallback((modelId: RealModelId, pieces: Item[]) => {
    const key = cacheKey(modelId, pieces);
    if (!pieces.length || inQueue.current.has(key)) return;
    inQueue.current.add(key);
    setRenders((r) => ({ ...r, [key]: 'queued' }));
    cancelled.current.delete(key);
    queue.current = queue.current.then(async () => {
      if (cancelled.current.has(key)) {
        cancelled.current.delete(key);
        inQueue.current.delete(key);
        return;
      }
      setRenders((r) => ({ ...r, [key]: 'running' }));
      try {
        await realTryOn(modelId, pieces);
        setRenders(({ [key]: _done, ...rest }) => rest);
        setRenderVersion((v) => v + 1);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Giydirme yapılamadı.';
        setRenders((r) => ({ ...r, [key]: { error: message } }));
        // Kredi bittiyse ya da sunucuya ulaşılamıyorsa sıradakileri boşuna deneme.
        if (/kredi|ulaşılamadı|anahtar/i.test(message)) cancelRenders();
      } finally {
        inQueue.current.delete(key);
      }
    });
  }, [cancelRenders]);

  const value = useMemo<Store>(
    () => ({ ...data, ready, weather, forecast, addItem, removeItem, updateItem, updateProfile, markWorn, giveFeedback, resetAll, tryOn, toggleTryOn, clearTryOn, renders, renderVersion, renderTryOn, cancelRenders, saveLook, setFavorite, removeLook, setTryOnIds }),
    [data, ready, weather, forecast, addItem, removeItem, updateItem, updateProfile, markWorn, giveFeedback, resetAll, tryOn, toggleTryOn, clearTryOn, renders, renderVersion, renderTryOn, cancelRenders, saveLook, setFavorite, removeLook, setTryOnIds]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
