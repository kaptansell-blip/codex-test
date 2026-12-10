/// <reference types="node" />
/**
 * Kredisiz kombin birleştirme.
 *
 * Her kıyafet mankene bir kez, tek başına giydirilir (FASHN). FASHN mankenin geri kalanını
 * neredeyse piksel piksel aynı bıraktığı için, bir giydirmede "mankene göre değişen bölge"
 * tam olarak o kıyafettir. Bu bölgeyi (maske) kesip katman katman üst üste koyarak her
 * kombinasyon anında ve ücretsiz oluşturulur:
 *   alt giydirmesi (zemin) → üst kıyafet → dış giyim → ayakkabı
 */
import { decode, encode } from 'jpeg-js';

type Img = { w: number; h: number; data: Uint8Array }; // RGBA

export function decodeDataUri(uri: string): Img | null {
  const m = /^data:image\/jpe?g;base64,(.+)$/s.exec(uri);
  if (!m) return null;
  try {
    const r = decode(Buffer.from(m[1], 'base64'), { useTArray: true, maxResolutionInMP: 30 });
    return { w: r.width, h: r.height, data: r.data };
  } catch {
    return null;
  }
}

export function decodeBuffer(buf: Buffer): Img {
  const r = decode(buf, { useTArray: true, maxResolutionInMP: 30 });
  return { w: r.width, h: r.height, data: r.data };
}

/** Çift doğrusal yeniden boyutlandırma (en-boy oranı esnetilir; FASHN çıktısı da böyle). */
function resize(src: Img, w: number, h: number): Img {
  if (src.w === w && src.h === h) return src;
  const out = new Uint8Array(w * h * 4);
  const sx = (src.w - 1) / Math.max(1, w - 1);
  const sy = (src.h - 1) / Math.max(1, h - 1);
  for (let y = 0; y < h; y++) {
    const fy = y * sy;
    const y0 = Math.floor(fy);
    const y1 = Math.min(src.h - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = x * sx;
      const x0 = Math.floor(fx);
      const x1 = Math.min(src.w - 1, x0 + 1);
      const tx = fx - x0;
      const a = (y0 * src.w + x0) * 4;
      const b = (y0 * src.w + x1) * 4;
      const c = (y1 * src.w + x0) * 4;
      const d = (y1 * src.w + x1) * 4;
      const o = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) {
        const top = src.data[a + k] * (1 - tx) + src.data[b + k] * tx;
        const bot = src.data[c + k] * (1 - tx) + src.data[d + k] * tx;
        out[o + k] = top * (1 - ty) + bot * ty;
      }
      out[o + 3] = 255;
    }
  }
  return { w, h, data: out };
}

/** Ayrılabilir kutu bulanıklaştırma (üç kez uygulanınca Gauss'a yakın). */
function boxBlur(a: Float32Array, w: number, h: number, r: number) {
  if (r < 1) return a;
  const tmp = new Float32Array(a.length);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = s / n;
      s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)];
    }
  }
  const out = new Float32Array(a.length);
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = s / n;
      s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

const gauss = (a: Float32Array, w: number, h: number, r: number) => boxBlur(boxBlur(boxBlur(a, w, h, r), w, h, r), w, h, r);

/** İkili aşındırma/genişletme (3×3), n kez. */
function morph(m: Uint8Array, w: number, h: number, n: number, grow: boolean) {
  let cur = m;
  for (let it = 0; it < n; it++) {
    const next = new Uint8Array(cur.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = grow ? 0 : 1;
        for (let dy = -1; dy <= 1 && v === (grow ? 0 : 1); dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) {
            if (!grow) v = 0;
            continue;
          }
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) {
              if (!grow) v = 0;
              continue;
            }
            const p = cur[yy * w + xx];
            if (grow && p) {
              v = 1;
              break;
            }
            if (!grow && !p) {
              v = 0;
              break;
            }
          }
        }
        next[y * w + x] = v;
      }
    }
    cur = next;
  }
  return cur;
}

/** Yalnızca en büyük bağlı parçayı (kıyafet) tutar; yüzdeki küçük farklar gibi lekeleri atar. */
function largestComponent(m: Uint8Array, w: number, h: number) {
  const label = new Int32Array(m.length);
  const stack = new Int32Array(m.length);
  let best = 0;
  let bestSize = 0;
  let id = 0;
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || label[i]) continue;
    id++;
    let sp = 0;
    let size = 0;
    stack[sp++] = i;
    label[i] = id;
    while (sp) {
      const p = stack[--sp];
      size++;
      const x = p % w;
      const y = (p - x) / w;
      const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (const q of nb) {
        if (q >= 0 && m[q] && !label[q]) {
          label[q] = id;
          stack[sp++] = q;
        }
      }
    }
    if (size > bestSize) {
      bestSize = size;
      best = id;
    }
  }
  const out = new Uint8Array(m.length);
  for (let i = 0; i < m.length; i++) out[i] = label[i] === best && best ? 1 : 0;
  return out;
}

/** Kıyafetin içindeki delikleri doldurur (ör. tişörte çok benzeyen açık renk gömlek). */
function fillHoles(m: Uint8Array, w: number, h: number) {
  const outside = new Uint8Array(m.length);
  const stack = new Int32Array(m.length);
  let sp = 0;
  const push = (p: number) => {
    if (!m[p] && !outside[p]) {
      outside[p] = 1;
      stack[sp++] = p;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (sp) {
    const p = stack[--sp];
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }
  const out = new Uint8Array(m.length);
  for (let i = 0; i < m.length; i++) out[i] = outside[i] ? 0 : 1;
  return out;
}

/** Giydirilmiş fotoğrafla çıplak manken arasındaki farktan kıyafet maskesi (0–1, yumuşak kenarlı). */
export function garmentMask(base: Img, layer: Img, threshold = 24, wholeGarment = true): Float32Array {
  // Hız için yarı çözünürlükte çalış, sonra büyüt.
  const w = Math.max(1, Math.floor(base.w / 2));
  const h = Math.max(1, Math.floor(base.h / 2));
  const b = resize(base, w, h);
  const l = resize(layer, w, h);
  let diff: Float32Array = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    diff[i] = Math.max(Math.abs(b.data[o] - l.data[o]), Math.abs(b.data[o + 1] - l.data[o + 1]), Math.abs(b.data[o + 2] - l.data[o + 2]));
  }
  diff = gauss(diff, w, h, 1);
  let m: Uint8Array = new Uint8Array(w * h);
  for (let i = 0; i < m.length; i++) m[i] = diff[i] > threshold ? 1 : 0;
  m = morph(morph(m, w, h, 2, false), w, h, 2, true); // küçük lekeleri sil
  if (wholeGarment) {
    m = largestComponent(m, w, h);
    m = morph(morph(m, w, h, 4, true), w, h, 4, false); // kenar boşluklarını kapat
    m = fillHoles(m, w, h);
  } else {
    m = morph(m, w, h, 3, true); // değişen bölgeyi biraz geniş tut
  }
  let soft: Float32Array = new Float32Array(m.length);
  for (let i = 0; i < m.length; i++) soft[i] = m[i];
  soft = boxBlur(soft, w, h, 1);
  // Tam boyuta büyüt (çift doğrusal).
  const out = new Float32Array(base.w * base.h);
  const sx = (w - 1) / Math.max(1, base.w - 1);
  const sy = (h - 1) / Math.max(1, base.h - 1);
  for (let y = 0; y < base.h; y++) {
    const fy = y * sy;
    const y0 = Math.floor(fy);
    const y1 = Math.min(h - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < base.w; x++) {
      const fx = x * sx;
      const x0 = Math.floor(fx);
      const x1 = Math.min(w - 1, x0 + 1);
      const tx = fx - x0;
      const top = soft[y0 * w + x0] * (1 - tx) + soft[y0 * w + x1] * tx;
      const bot = soft[y1 * w + x0] * (1 - tx) + soft[y1 * w + x1] * tx;
      out[y * base.w + x] = top * (1 - ty) + bot * ty;
    }
  }
  return out;
}

/**
 * Kombin oluşturur. `ground`: alt parçanın giydirmesi (yoksa çıplak manken).
 * `layers`: üstten öncekine doğru bindirilecek tek parça giydirmeleri (üst, dış giyim, ayakkabı).
 */
export function composeLook(base: Img, ground: Img | null, layers: Img[]): string {
  const W = (ground ?? layers[0] ?? base).w;
  const H = (ground ?? layers[0] ?? base).h;
  const b = resize(base, W, H);
  const canvas = new Uint8Array((ground ? resize(ground, W, H) : b).data);
  for (const layer of layers) {
    const l = resize(layer, W, H);
    const a = garmentMask(b, l);
    // Zeminin (alt katmanların) mankende değiştirmediği yerlerde üst katman olduğu gibi
    // kullanılır: tişörte çok benzeyen açık renk kıyafetlerde bile kenar kaybolmaz.
    const changed = garmentMask(b, { w: W, h: H, data: canvas }, 24, false);
    for (let i = 0; i < a.length; i++) {
      const t = Math.max(a[i], 1 - changed[i]);
      if (t <= 0) continue;
      const o = i * 4;
      for (let k = 0; k < 3; k++) canvas[o + k] = l.data[o + k] * t + canvas[o + k] * (1 - t);
    }
  }
  const jpg = encode({ width: W, height: H, data: canvas }, 90);
  return `data:image/jpeg;base64,${Buffer.from(jpg.data).toString('base64')}`;
}
