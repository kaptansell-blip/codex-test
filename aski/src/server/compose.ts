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

// Yeşil manken kıyafeti (gölgeli koyu yeşiller dahil).
const isChroma = (d: Uint8Array, o: number) => d[o + 1] > 60 && d[o + 1] - Math.max(d[o], d[o + 2]) > 30;

/**
 * Yeşil (chroma) mankenden kalan yerleri temizler. Yalnızca mankenin yeşil olduğu yerlere bakılır:
 * - geniş ve mankenle aynı kalmış yeşil alanlar normal manken fotoğrafından alınır
 *   (ör. sadece gömlek seçiliyse pantolon bej pantolon olarak görünür);
 * - ince yeşil şeritler (ör. gömlek eteğinin altı) komşu piksellerle doldurulur.
 * Kullanıcının kendi yeşil kıyafeti geniş ve mankenden farklı olduğundan dokunulmaz.
 */
function cleanChroma(canvas: Uint8Array, base: Img, original: Img | null, W: number, H: number) {
  const left = new Uint8Array(W * H);
  let any = false;
  for (let i = 0; i < left.length; i++) {
    const o = i * 4;
    if (isChroma(canvas, o) && isChroma(base.data, o)) {
      left[i] = 1;
      any = true;
    }
  }
  if (!any) return;
  const wide = morph(morph(left, W, H, 6, false), W, H, 6, true);
  // Geniş alanda mankenden çok farklı tonda yeşil: kullanıcının yeşil kıyafeti olabilir.
  // Yalnızca büyük bir alan tutuyorsa korunur; küçük parçalar gölge farkıdır.
  const keep = new Uint8Array(W * H);
  let kept = 0;
  for (let i = 0; i < keep.length; i++) {
    if (!wide[i]) continue;
    const o = i * 4;
    const d = Math.max(
      Math.abs(canvas[o] - base.data[o]),
      Math.abs(canvas[o + 1] - base.data[o + 1]),
      Math.abs(canvas[o + 2] - base.data[o + 2]),
    );
    if (d > 85) {
      keep[i] = 1;
      kept++;
    }
  }
  if (kept < W * H * 0.01) keep.fill(0);
  const todo = new Uint8Array(W * H);
  for (let i = 0; i < todo.length; i++) {
    if (!left[i] || keep[i]) continue;
    if (wide[i] && original) {
      const o = i * 4;
      canvas[o] = original.data[o];
      canvas[o + 1] = original.data[o + 1];
      canvas[o + 2] = original.data[o + 2];
      continue;
    }
    todo[i] = 1;
  }
  // Kenarlardaki yeşilimsi geçiş pikselleri: mankenin yeşil kıyafetine 5 pikselden yakın,
  // hâlâ yeşile çalan her piksel komşularından doldurulur.
  const baseGreen = new Uint8Array(W * H);
  for (let i = 0; i < baseGreen.length; i++) baseGreen[i] = isChroma(base.data, i * 4) ? 1 : 0;
  const near = morph(baseGreen, W, H, 5, true);
  const keepNear = morph(keep, W, H, 2, true);
  for (let i = 0; i < near.length; i++) {
    if (!near[i] || todo[i] || keepNear[i]) continue;
    const o = i * 4;
    if (canvas[o + 1] > Math.max(canvas[o], canvas[o + 2]) + 6) todo[i] = 1;
  }
  // Kalıntının çevresindeki yeşil yansımayı (ör. gömlek eteğinde açık nane tonu) nötrle.
  const spill = new Uint8Array(W * H);
  for (let i = 0; i < spill.length; i++) spill[i] = todo[i] || (left[i] && !keep[i]) ? 1 : 0;
  const fringe = morph(spill, W, H, 6, true);
  // Dıştan içe, bilinen komşuların ortalamasıyla doldur.
  for (let pass = 0; pass < 60; pass++) {
    const fill: number[] = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!todo[i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const j = yy * W + xx;
          if (todo[j]) continue;
          const o = j * 4;
          r += canvas[o];
          g += canvas[o + 1];
          b += canvas[o + 2];
          n++;
        }
        if (n) fill.push(i, r / n, g / n, b / n);
      }
    }
    if (!fill.length) break;
    for (let k = 0; k < fill.length; k += 4) {
      const o = fill[k] * 4;
      canvas[o] = fill[k + 1];
      canvas[o + 1] = fill[k + 2];
      canvas[o + 2] = fill[k + 3];
      todo[fill[k]] = 0;
    }
  }
  for (let i = 0; i < fringe.length; i++) {
    if (!fringe[i] || keep[i]) continue;
    const o = i * 4;
    const m = Math.max(canvas[o], canvas[o + 2]);
    if (canvas[o + 1] > m) canvas[o + 1] = m;
  }
}

export type LayerType = 'top' | 'outer' | 'shoes';

/**
 * Kombin oluşturur.
 * - `base`: kıyafetlerin giydirildiği manken (tercihen yeşil kıyafetli).
 * - `original`: kullanıcıya gösterilen normal manken (yeşil kalan yerleri doldurmak için).
 * - `ground`: alt parçanın giydirmesi (yoksa manken).
 * - `layers`: sırayla bindirilecek tek parça giydirmeleri (üst, dış giyim, ayakkabı), `types` türleri.
 */
export function composeLook(base: Img, original: Img | null, ground: Img | null, layers: Img[], types: LayerType[] = []): string {
  const W = (ground ?? layers[0] ?? base).w;
  const H = (ground ?? layers[0] ?? base).h;
  const b = resize(base, W, H);
  const orig = original ? resize(original, W, H) : null;
  const canvas = new Uint8Array((ground ? resize(ground, W, H) : b).data);
  layers.forEach((layer, n) => {
    const l = resize(layer, W, H);
    const a = garmentMask(b, l);
    // Zeminin (alt katmanların) mankende değiştirmediği yerlerde üst katman olduğu gibi
    // kullanılır: tişörte çok benzeyen açık renk kıyafetlerde bile kenar kaybolmaz.
    const changed = garmentMask(b, { w: W, h: H, data: canvas }, 24, false);
    // Dış giyim, alttaki kıyafeti kendi yatay sınırları dışında örter (ör. paltodan taşan kısa kol).
    let rowMin: Int32Array | null = null;
    let rowMax: Int32Array | null = null;
    if (types[n] === 'outer') {
      rowMin = new Int32Array(H).fill(-1);
      rowMax = new Int32Array(H).fill(-1);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (a[y * W + x] > 0.5) {
            if (rowMin[y] < 0) rowMin[y] = x;
            rowMax[y] = x;
          }
        }
      }
    }
    for (let i = 0; i < a.length; i++) {
      let t = Math.max(a[i], 1 - changed[i]);
      if (rowMin && rowMax) {
        const y = Math.floor(i / W);
        const x = i - y * W;
        if (rowMin[y] >= 0 && (x < rowMin[y] - 3 || x > rowMax[y] + 3)) t = 1;
      }
      if (t <= 0) continue;
      const o = i * 4;
      for (let k = 0; k < 3; k++) canvas[o + k] = l.data[o + k] * t + canvas[o + k] * (1 - t);
    }
  });
  cleanChroma(canvas, b, orig, W, H);
  const jpg = encode({ width: W, height: H, data: canvas }, 90);
  return `data:image/jpeg;base64,${Buffer.from(jpg.data).toString('base64')}`;
}
