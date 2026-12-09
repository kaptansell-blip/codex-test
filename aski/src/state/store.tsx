import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { categoryOf } from '@/lib/garments';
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
};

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

  const value = useMemo<Store>(
    () => ({ ...data, ready, weather, forecast, addItem, removeItem, updateItem, updateProfile, markWorn, giveFeedback, resetAll, tryOn, toggleTryOn, clearTryOn }),
    [data, ready, weather, forecast, addItem, removeItem, updateItem, updateProfile, markWorn, giveFeedback, resetAll, tryOn, toggleTryOn, clearTryOn]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
