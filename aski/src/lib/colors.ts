/**
 * Kıyafet renk paleti. Her renk için kombin motorunun kullandığı bilgiler:
 * - neutral: her şeyle giyilebilen temel renkler (siyah, beyaz, lacivert, bej, kahve…)
 * - family: aynı aileden renkler (ör. kahve tonları) "ton uyumu" sayılır
 * - metal: takılar için altın/gümüş ayrımı (ten alt tonuyla eşleştirilir)
 */
export type ColorInfo = {
  id: string;
  name: string;
  hex: string;
  neutral: boolean;
  family: 'white' | 'beige' | 'brown' | 'grey' | 'black' | 'navy' | 'blue' | 'green' | 'red' | 'pink' | 'yellow' | 'purple';
  metal?: 'gold' | 'silver';
};

export const COLORS: ColorInfo[] = [
  { id: 'beyaz', name: 'Beyaz', hex: '#FBFAF7', neutral: true, family: 'white' },
  { id: 'krem', name: 'Krem', hex: '#EFE6D6', neutral: true, family: 'beige' },
  { id: 'bej', name: 'Bej', hex: '#D9C7A6', neutral: true, family: 'beige' },
  { id: 'camel', name: 'Camel', hex: '#C19A6B', neutral: true, family: 'brown' },
  { id: 'taba', name: 'Taba', hex: '#9C6B4E', neutral: true, family: 'brown' },
  { id: 'kahve', name: 'Kahve', hex: '#6B4430', neutral: true, family: 'brown' },
  { id: 'gri', name: 'Gri', hex: '#8A8D91', neutral: true, family: 'grey' },
  { id: 'antrasit', name: 'Antrasit', hex: '#3A3B3F', neutral: true, family: 'grey' },
  { id: 'siyah', name: 'Siyah', hex: '#232326', neutral: true, family: 'black' },
  { id: 'lacivert', name: 'Lacivert', hex: '#25304A', neutral: true, family: 'navy' },
  { id: 'denim', name: 'Denim', hex: '#3B4F70', neutral: true, family: 'navy' },
  { id: 'acikmavi', name: 'Açık mavi', hex: '#C9D6E6', neutral: false, family: 'blue' },
  { id: 'adacayi', name: 'Adaçayı', hex: '#A9B7A0', neutral: false, family: 'green' },
  { id: 'haki', name: 'Haki', hex: '#6B6B47', neutral: true, family: 'green' },
  { id: 'zumrut', name: 'Zümrüt', hex: '#1F5C4A', neutral: false, family: 'green' },
  { id: 'bordo', name: 'Bordo', hex: '#6E2335', neutral: false, family: 'red' },
  { id: 'kirmizi', name: 'Kırmızı', hex: '#B0302E', neutral: false, family: 'red' },
  { id: 'pudra', name: 'Pudra', hex: '#E8C4C4', neutral: false, family: 'pink' },
  { id: 'hardal', name: 'Hardal', hex: '#C9A227', neutral: false, family: 'yellow' },
  { id: 'murdum', name: 'Mürdüm', hex: '#5C2140', neutral: false, family: 'purple' },
  { id: 'altin', name: 'Altın', hex: '#C9A24A', neutral: true, family: 'yellow', metal: 'gold' },
  { id: 'gumus', name: 'Gümüş', hex: '#B8B9BD', neutral: true, family: 'grey', metal: 'silver' },
  { id: 'inci', name: 'İnci', hex: '#ECE6DA', neutral: true, family: 'white', metal: 'silver' },
];

const byId = new Map(COLORS.map((c) => [c.id, c]));

export function colorInfo(id: string): ColorInfo {
  return byId.get(id) ?? COLORS[0];
}

export function hexOf(id: string): string {
  return colorInfo(id).hex;
}

/** Algılanan parlaklık (0 koyu – 1 açık) */
export function lightness(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** Renk tekerleğindeki açı (0–360) */
export function hue(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

export function hueDistance(a: string, b: string): number {
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 360 - d);
}
