import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { categoryOf } from '@/lib/garments';
import { cleanGarmentPhoto, persistPhoto } from '@/lib/photos';
import type { RealModelId } from '@/lib/real-model';
import { cacheKey, realTryOn } from '@/lib/real-tryon';
import type { DayForecast, Item, Profile, WearRecord, Weather } from '@/lib/types';
import { fetchWeather, SAMPLE_WEATHER, sampleForecast } from '@/lib/weather';

const KEY = 'aski/v1';

export type Feedback = { key: string; liked: boolean; at: string };

type Persisted = {
  items: Item[];
  profile: Profile;
  history: WearRecord[];
  feedback: Feedback[];
};

const DEFAULT_PROFILE: Profile = {
  heightCm: 168,
  weightKg: 62,
  gender: 'kadin',
  tone: 'sicak',
  styles: ['klasik', 'minimal'],
  closetMaterial: 'ceviz',
};

const INITIAL: Persisted = { items: [], profile: DEFAULT_PROFILE, history: [], feedback: [] };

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
          setData({ ...INITIAL, ...parsed, items, profile: { ...DEFAULT_PROFILE, ...parsed.profile } });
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

  const addItem = useCallback((item: Item) => setData((d) => ({ ...d, items: [item, ...d.items] })), []);
  const updateItem = useCallback(
    (id: string, patch: Partial<Item>) =>
      setData((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
    []
  );
  const removeItem = useCallback((id: string) => setData((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) })), []);
  const updateProfile = useCallback(
    (patch: Partial<Profile>) => setData((d) => ({ ...d, profile: { ...d.profile, ...patch } })),
    []
  );
  const markWorn = useCallback((itemIds: string[]) => {
    const date = new Date().toISOString().slice(0, 10);
    setData((d) => ({ ...d, history: [...d.history.filter((h) => h.date !== date), { date, itemIds }] }));
  }, []);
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

  // --- Arka planda fotoğraf düzeltme: "cleaning" işaretli parçalar ikişer ikişer işlenir.
  const cleaningNow = useRef(new Set<string>());
  useEffect(() => {
    if (!ready) return;
    const waiting = data.items.filter((i) => i.cleaning && i.photoUri && !cleaningNow.current.has(i.id));
    for (const it of waiting.slice(0, Math.max(0, 2 - cleaningNow.current.size))) {
      cleaningNow.current.add(it.id);
      const original = it.photoUri!;
      cleanGarmentPhoto(original)
        .then((img) => persistPhoto(img))
        .then((uri) => ({ photoUri: uri, cleaning: undefined, cleanError: undefined }))
        .catch((e) => ({ cleaning: undefined, cleanError: e instanceof Error ? e.message : 'Fotoğraf düzeltilemedi.' }))
        .then((patch) => {
          cleaningNow.current.delete(it.id);
          setData((d) => ({ ...d, items: d.items.map((i) => (i.id === it.id ? { ...i, ...patch } : i)) }));
        });
    }
  }, [data.items, ready]);

  // --- Arka planda giydirme: sırayla çalışan kuyruk (aynı alt/üst ara adımları yeniden kullanılsın).
  const [renders, setRenders] = useState<Record<string, RenderState>>({});
  const [renderVersion, setRenderVersion] = useState(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const inQueue = useRef(new Set<string>());
  const renderTryOn = useCallback((modelId: RealModelId, pieces: Item[]) => {
    const key = cacheKey(modelId, pieces);
    if (!pieces.length || inQueue.current.has(key)) return;
    inQueue.current.add(key);
    setRenders((r) => ({ ...r, [key]: 'queued' }));
    queue.current = queue.current.then(async () => {
      setRenders((r) => ({ ...r, [key]: 'running' }));
      try {
        await realTryOn(modelId, pieces);
        setRenders(({ [key]: _done, ...rest }) => rest);
        setRenderVersion((v) => v + 1);
      } catch (e) {
        setRenders((r) => ({ ...r, [key]: { error: e instanceof Error ? e.message : 'Giydirme yapılamadı.' } }));
      } finally {
        inQueue.current.delete(key);
      }
    });
  }, []);

  const value = useMemo<Store>(
    () => ({ ...data, ready, weather, forecast, addItem, removeItem, updateItem, updateProfile, markWorn, giveFeedback, resetAll, tryOn, toggleTryOn, clearTryOn, renders, renderVersion, renderTryOn }),
    [data, ready, weather, forecast, addItem, removeItem, updateItem, updateProfile, markWorn, giveFeedback, resetAll, tryOn, toggleTryOn, clearTryOn, renders, renderVersion, renderTryOn]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
