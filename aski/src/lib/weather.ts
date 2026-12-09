import type { DayForecast, Weather } from './types';

/**
 * Hava durumu: Open-Meteo (anahtarsız, ücretsiz katman ticari olmayan kullanım içindir;
 * yayına çıkmadan önce ticari plan ya da başka bir sağlayıcı seçilmeli).
 * İnternet yoksa örnek veriye döner.
 */
const ISTANBUL = { lat: 41.01, lon: 28.98 };

const CODES: [number[], string, boolean][] = [
  [[0], 'Açık', false],
  [[1, 2], 'Parçalı bulutlu', false],
  [[3], 'Bulutlu', false],
  [[45, 48], 'Sisli', false],
  [[51, 53, 55, 56, 57], 'Çiseleme', true],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'Yağmurlu', true],
  [[71, 73, 75, 77, 85, 86], 'Karlı', true],
  [[95, 96, 99], 'Fırtınalı', true],
];

function describe(code: number): { description: string; rainy: boolean } {
  const hit = CODES.find(([codes]) => codes.includes(code));
  return hit ? { description: hit[1], rainy: hit[2] } : { description: 'Bulutlu', rainy: false };
}

export const SAMPLE_WEATHER: Weather = { tempC: 12, description: 'Bulutlu', rainy: false, sample: true };

export function sampleForecast(start: Date): DayForecast[] {
  const temps = [10, 11, 12, 13, 9, 14, 12];
  const descs = ['Yağmurlu', 'Bulutlu', 'Bulutlu', 'Açık', 'Yağmurlu', 'Açık', 'Parçalı bulutlu'];
  return temps.map((t, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return { date: d.toISOString().slice(0, 10), maxC: t, description: descs[i], rainy: descs[i] === 'Yağmurlu' };
  });
}

export async function fetchWeather(): Promise<{ now: Weather; days: DayForecast[] }> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${ISTANBUL.lat}&longitude=${ISTANBUL.lon}` +
    '&current=temperature_2m,weather_code&daily=temperature_2m_max,weather_code&timezone=auto&forecast_days=7';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Hava durumu alınamadı (${res.status})`);
  const json = await res.json();
  const now = describe(json.current.weather_code);
  return {
    now: { tempC: json.current.temperature_2m, ...now, sample: false },
    days: (json.daily.time as string[]).map((date, i) => ({
      date,
      maxC: json.daily.temperature_2m_max[i],
      ...describe(json.daily.weather_code[i]),
    })),
  };
}
