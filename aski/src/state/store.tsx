import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { SAMPLE_WARDROBE } from '@/lib/sample-wardrobe';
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
  shape: 'kum',
  tone: 'sicak',
  styles: ['klasik', 'minimal'],
  closetMaterial: 'ceviz',
};

const INITIAL: Persisted = { items: SAMPLE_WARDROBE, profile: DEFAULT_PROFILE, history: [], feedback: [] };

type Store = Persisted & {
  ready: boolean;
  weather: Weather;
  forecast: DayForecast[];
  addItem: (item: Item) => void;
  removeItem: (id: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  markWorn: (itemIds: string[]) => void;
  giveFeedback: (key: string, liked: boolean) => void;
  resetAll: () => void;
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
          setData({ ...INITIAL, ...parsed, profile: { ...DEFAULT_PROFILE, ...parsed.profile } });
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

  const value = useMemo<Store>(
    () => ({ ...data, ready, weather, forecast, addItem, removeItem, updateProfile, markWorn, giveFeedback, resetAll }),
    [data, ready, weather, forecast, addItem, removeItem, updateProfile, markWorn, giveFeedback, resetAll]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
