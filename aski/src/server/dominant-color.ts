/// <reference types="node" />
/**
 * Kıyafet fotoğrafındaki baskın rengi bulur ve uygulamanın renk paletindeki en yakın
 * renge eşler. Ücretsizdir, yapay zekâ kullanmaz; yalnızca JPEG piksellerine bakar.
 */
import { decode } from 'jpeg-js';

import { COLORS } from '@/lib/colors';

type RGB = [number, number, number];

function toLab([r, g, b]: RGB): RGB {
  const lin = (c: number) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const hexToRgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Takı renkleri (altın/gümüş/inci) kumaş için seçilmez. */
const FABRIC = COLORS.filter((c) => !c.metal).map((c) => ({ id: c.id, lab: toLab(hexToRgb(c.hex)) }));

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/** data:image/jpeg;base64,... → renk id'si (ör. 'bordo'). Çözülemezse null. */
export function dominantColor(dataUri: string): string | null {
  const m = /^data:image\/jpe?g;base64,(.+)$/s.exec(dataUri);
  if (!m) return null;
  let img: { width: number; height: number; data: Uint8Array };
  try {
    img = decode(Buffer.from(m[1], 'base64'), { useTArray: true, maxResolutionInMP: 30 });
  } catch {
    return null;
  }
  const { width: w, height: h, data } = img;
  const step = Math.max(1, Math.floor(Math.min(w, h) / 120));
  const px = (x: number, y: number): RGB => {
    const i = (y * w + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };

  // Kenarlardaki pikseller arka planı (yatak, beyaz zemin…) temsil eder.
  const border: RGB[] = [];
  const edge = Math.max(2, Math.floor(Math.min(w, h) * 0.04));
  for (let x = 0; x < w; x += step) {
    for (let y = 0; y < edge; y += step) border.push(px(x, y), px(x, h - 1 - y));
  }
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < edge; x += step) border.push(px(x, y), px(w - 1 - x, y));
  }
  const bg = toLab([0, 1, 2].map((k) => median(border.map((p) => p[k]))) as RGB);

  // Ortadaki bölge kıyafeti temsil eder; arka plana benzeyen pikselleri ayıkla.
  const center: RGB[] = [];
  for (let y = Math.floor(h * 0.2); y < h * 0.8; y += step) {
    for (let x = Math.floor(w * 0.25); x < w * 0.75; x += step) center.push(px(x, y));
  }
  const fg = center.filter((p) => dist(toLab(p), bg) > 14);
  const use = fg.length > center.length * 0.12 ? fg : center;
  const labs = use.map(toLab);
  const target: RGB = [0, 1, 2].map((k) => median(labs.map((l) => l[k]))) as RGB;

  let best = FABRIC[0];
  let bestD = Infinity;
  for (const c of FABRIC) {
    const d = dist(c.lab, target);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best.id;
}
