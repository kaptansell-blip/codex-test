/**
 * Kombin motoru.
 *
 * Kombinleri rastgele değil, açıkça yazılmış stil kurallarıyla puanlar:
 *  - Renk uyumu: nötr taban + en fazla bir vurgu rengi, açık–koyu kontrast,
 *    ton sür ton, analog/tamamlayıcı renkler
 *  - Ayakkabı ile kemerin aynı renk ailesinden olması
 *  - Ortama uygun resmiyet (günlük / ofis / akşam)
 *  - Hava durumu: sıcaklığa göre kalınlık ve dış giyim
 *  - Takı metalinin ten alt tonuyla uyumu (sıcak → altın, soğuk → gümüş)
 *  - Son günlerde giyilen parçaları tekrar etmeme
 *  - Kullanıcının isteği ("uzun", "yazlık", "toplantı"…)
 *
 * Her kural tetiklendiğinde kullanıcıya gösterilen bir gerekçe üretir.
 */
import { colorInfo, hexOf, hueDistance, lightness } from './colors';
import { categoryOf } from './garments';
import type { Item, Look, Occasion, Profile, WearRecord, Weather } from './types';

export type Request = {
  occasion: Occasion;
  wantsLong: boolean;
};

export type Outfit = {
  key: string;
  top: Item;
  bottom: Item;
  shoes: Item;
  outer?: Item;
  belt?: Item;
  accessories: Item[];
  score: number;
  reasons: string[];
  title: string;
  tag: string;
};

const OCCASION_TITLES: Record<Occasion, string> = {
  casual: 'Rahat şıklık',
  office: 'Toplantıya hazır',
  evening: 'Akşam şıklığı',
  summer: 'Yaz esintisi',
};

export const OCCASION_LABELS: Record<Occasion, string> = {
  casual: 'Günlük',
  office: 'Ofis',
  evening: 'Akşam',
  summer: 'Yazlık',
};

const TARGET_FORMALITY: Record<Occasion, number> = { casual: 1.4, office: 2.7, evening: 2.6, summer: 1.3 };

export function parseRequest(text: string, fallback: Occasion = 'casual'): Request {
  const t = text.toLocaleLowerCase('tr');
  const wantsLong = /(uzun|kapal|dekolte|bol kesim)/.test(t);
  let occasion: Occasion = fallback;
  if (/(akşam|yemek|davet|randevu|düğün|gece)/.test(t)) occasion = 'evening';
  else if (/(iş|toplant|ofis|resmi|sunum|mülakat|görüşme)/.test(t)) occasion = 'office';
  else if (/(yaz|hafif|ferah|keten|plaj|tatil)/.test(t)) occasion = 'summer';
  else if (/(rahat|günlük|spor|gezme|kahve)/.test(t)) occasion = 'casual';
  return { occasion, wantsLong };
}

type Ctx = {
  weather: Weather;
  request: Request;
  profile: Profile;
  recentIds: Set<string>;
};

function scoreBase(top: Item, bottom: Item, shoes: Item, outer: Item | undefined, ctx: Ctx) {
  let score = 0;
  const reasons: { w: number; text: string }[] = [];
  const pieces = [top, bottom, shoes, ...(outer ? [outer] : [])];
  const infos = pieces.map((p) => colorInfo(p.color));

  // --- Renk uyumu ---
  const accents = pieces.filter((p, i) => !infos[i].neutral);
  const uniqueAccentFamilies = new Set(accents.map((a) => colorInfo(a.color).family));
  if (uniqueAccentFamilies.size === 0) {
    score += 0.5;
  } else if (uniqueAccentFamilies.size === 1) {
    score += 1.2;
    const a = colorInfo(accents[0].color);
    reasons.push({ w: 1.2, text: `${a.name} tek vurgu rengi; geri kalan nötr parçalar onu öne çıkarıyor.` });
  } else if (uniqueAccentFamilies.size === 2) {
    const [a, b] = accents;
    const d = hueDistance(hexOf(a.color), hexOf(b.color));
    if (d < 45) {
      score += 0.8;
      reasons.push({ w: 0.8, text: 'Vurgu renkleri renk tekerleğinde komşu (analog); yumuşak bir uyum veriyor.' });
    } else if (d > 150) {
      score += 0.6;
      reasons.push({ w: 0.6, text: 'Tamamlayıcı iki renk; dengeli kullanıldığında canlı bir kontrast.' });
    } else {
      score -= 2;
    }
  } else {
    score -= 3.5;
  }

  const lTop = lightness(hexOf(top.color));
  const lBottom = lightness(hexOf(bottom.color));
  const topInfo = colorInfo(top.color);
  const bottomInfo = colorInfo(bottom.color);
  if (Math.abs(lTop - lBottom) > 0.35) {
    score += 1;
    reasons.push({ w: 1, text: `${topInfo.name} ve ${bottomInfo.name.toLocaleLowerCase('tr')}: açık ile koyunun klasik kontrastı.` });
  } else if (topInfo.family === bottomInfo.family) {
    score += 0.9;
    reasons.push({ w: 0.9, text: 'Üst ve alt aynı renk ailesinden; ton sür ton, boyu uzun gösterir.' });
  } else if (Math.abs(lTop - lBottom) < 0.12 && !topInfo.neutral && !bottomInfo.neutral) {
    score -= 1;
  }

  // --- Resmiyet ---
  const target = TARGET_FORMALITY[ctx.request.occasion];
  const core = [top, bottom, shoes, ...(outer ? [outer] : [])];
  const avg = core.reduce((s, p) => s + p.formality, 0) / core.length;
  score -= Math.abs(avg - target) * 2;
  const spread = Math.max(...core.map((p) => p.formality)) - Math.min(...core.map((p) => p.formality));
  if (spread >= 2) score -= 1;

  // --- Hava durumu ---
  const t = ctx.weather.tempC;
  const targetWarmth = t < 13 ? 3 : t < 19 ? 2 : 1;
  const summer = ctx.request.occasion === 'summer';
  score -= Math.abs(top.warmth - (summer ? 1 : targetWarmth)) * 1.3;
  score -= Math.abs(bottom.warmth - (summer ? 1 : Math.min(targetWarmth, 2))) * 0.9;
  if ((summer || t >= 22) && shoes.kind === 'boots') score -= 2.5;
  if (summer || t >= 24) {
    if (lTop > 0.55 && lBottom > 0.55) {
      score += 0.8;
      reasons.push({ w: 0.9, text: 'Açık renkler güneşi daha az emer; yazın ferah ve hafif gösterir.' });
    }
    if (lTop < 0.3) score -= 0.8;
    if (lBottom < 0.3) score -= 0.8;
  }
  if (summer && t < 18) {
    reasons.push({ w: 0.7, text: `Bugün hava ${Math.round(t)}°C; dışarı çıkarken yanına ince bir hırka almanı öneririm.` });
  }
  if (t < 16 && !summer) {
    if (!outer) score -= 3;
    else if (outer.warmth >= (t < 10 ? 3 : 2)) {
      score += 1;
      reasons.push({ w: 1.1, text: `Hava ${Math.round(t)}°C${ctx.weather.rainy ? ' ve yağışlı' : ''}; ${outer.name.toLocaleLowerCase('tr')} ekledim.` });
    }
  } else if (t >= 22 && outer) {
    score -= 2.5;
  } else if (summer && t < 16 && outer) {
    score -= 1.5;
  }
  if (ctx.weather.rainy && shoes.kind === 'boots') {
    score += 0.6;
    reasons.push({ w: 0.6, text: 'Yağmura karşı bot daha güvenli.' });
  }
  if (ctx.weather.rainy && shoes.color === 'beyaz') score -= 0.8;

  // --- Akşam: koyu tonlar ---
  if (ctx.request.occasion === 'evening') {
    const avgL = (lTop + lBottom + lightness(hexOf(shoes.color))) / 3;
    if (avgL < 0.35) {
      score += 1.2;
      reasons.push({ w: 1.15, text: 'Koyu tonlar akşam ışığında daha şık ve derin durur.' });
    }
    if (shoes.kind === 'boots') score -= 0.7;
  }

  // --- İstek: uzun ---
  if (ctx.request.wantsLong) {
    if (top.long && bottom.long) {
      score += 1.5;
      reasons.push({ w: 2, text: 'İstediğin gibi uzun kesim: uzun kollu üst ve uzun boy alt.' });
    } else {
      score -= 5;
    }
  }

  // --- Tekrar etmeme ---
  for (const p of core) if (ctx.recentIds.has(p.id)) score -= 2;

  return { score, reasons };
}

function pickBelt(bottom: Item, shoes: Item, belts: Item[]): { belt?: Item; bonus: number; reason?: string } {
  if (bottom.kind !== 'pants' && bottom.kind !== 'skirt') return { bonus: 0 };
  const shoeInfo = colorInfo(shoes.color);
  const match = belts.find((b) => colorInfo(b.color).family === shoeInfo.family);
  if (match) {
    return { belt: match, bonus: 1, reason: `Kemer ve ayakkabı aynı ${shoeInfo.name.toLocaleLowerCase('tr')} tonunda; kombin baştan aşağı bütün duruyor.` };
  }
  return { bonus: 0 };
}

function pickAccessories(accs: Item[], ctx: Ctx, formality: number): { items: Item[]; reasons: string[] } {
  const preferred = ctx.profile.tone === 'sicak' ? 'gold' : ctx.profile.tone === 'soguk' ? 'silver' : undefined;
  const items: Item[] = [];
  const reasons: string[] = [];
  const jewelry = accs
    .filter((a) => a.kind === 'earring' || a.kind === 'necklace')
    .map((a) => {
      let s = -Math.abs(a.formality - formality);
      const metal = colorInfo(a.color).metal;
      if (preferred && metal === preferred) s += 1;
      if (ctx.recentIds.has(a.id)) s -= 0.5;
      return { a, s };
    })
    .sort((x, y) => y.s - x.s);
  if (jewelry[0]) {
    items.push(jewelry[0].a);
    const metal = colorInfo(jewelry[0].a.color).metal;
    if (preferred && metal === preferred) {
      reasons.push(
        preferred === 'gold'
          ? 'Altın takı, sıcak ten alt tonunla en uyumlu metal.'
          : 'Gümüş tonlu takı, soğuk ten alt tonunla en uyumlu metal.'
      );
    } else {
      reasons.push('Tek takı yeterli; sade kombinde dikkati yüze çeker.');
    }
  }
  if (ctx.request.occasion === 'office') {
    const watch = accs.find((a) => a.kind === 'watch');
    if (watch) {
      items.push(watch);
      reasons.push('İş ortamında saat sade ve ciddi bir tamamlayıcı.');
    }
  }
  if (ctx.request.occasion === 'summer' && ctx.weather.tempC >= 18) {
    const hat = accs.find((a) => a.kind === 'hat');
    if (hat) {
      items.push(hat);
      reasons.push('Hasır şapka yazlık havayı tamamlar, güneşten de korur.');
    }
  }
  return { items, reasons };
}

export function suggestOutfits(
  items: Item[],
  weather: Weather,
  request: Request,
  profile: Profile,
  history: WearRecord[],
  feedback: Map<string, boolean> = new Map(),
  today = new Date()
): Outfit[] {
  const by = (c: string) => items.filter((i) => categoryOf(i.kind) === c);
  const tops = by('top');
  const bottoms = by('bottom');
  const shoes = by('shoes');
  const outers = by('outer');
  const belts = by('belt');
  const accs = by('accessory');
  if (!tops.length || !bottoms.length || !shoes.length) return [];

  const since = new Date(today);
  since.setDate(since.getDate() - 3);
  const recentIds = new Set(history.filter((h) => new Date(h.date) >= since).flatMap((h) => h.itemIds));
  const ctx: Ctx = { weather, request, profile, recentIds };

  const results: Outfit[] = [];
  const outerOptions: (Item | undefined)[] = [undefined, ...outers];
  for (const top of tops)
    for (const bottom of bottoms)
      for (const shoe of shoes)
        for (const outer of outerOptions) {
          const base = scoreBase(top, bottom, shoe, outer, ctx);
          const belt = pickBelt(bottom, shoe, belts);
          const reasons = [...base.reasons];
          if (belt.reason) reasons.push({ w: 1, text: belt.reason });
          const key = [top.id, bottom.id, shoe.id, outer?.id ?? '-'].join('|');
          const liked = feedback.get(key);
          const fbScore = liked === true ? 1.5 : liked === false ? -4 : 0;
          results.push({
            key,
            top,
            bottom,
            shoes: shoe,
            outer,
            belt: belt.belt,
            accessories: [],
            score: base.score + belt.bonus + fbScore,
            reasons: reasons.sort((a, b) => b.w - a.w).map((r) => r.text),
            title: request.wantsLong ? 'Uzun ve zarif' : OCCASION_TITLES[request.occasion],
            tag: `${OCCASION_LABELS[request.occasion]} · ${Math.round(weather.tempC)}°C`,
          });
        }

  results.sort((a, b) => b.score - a.score);

  // Çeşitlilik: aynı üst+alt ikilisini tekrar önermemek için ilkini tut
  const seen = new Set<string>();
  const diverse: Outfit[] = [];
  for (const o of results) {
    const k = o.top.id + o.bottom.id;
    if (seen.has(k)) continue;
    seen.add(k);
    const formality = (o.top.formality + o.bottom.formality + o.shoes.formality) / 3;
    const acc = pickAccessories(accs, ctx, formality);
    o.accessories = acc.items;
    o.reasons = [...o.reasons, ...acc.reasons].slice(0, 4);
    diverse.push(o);
    if (diverse.length >= 8) break;
  }
  return diverse;
}

export function outfitItems(o: Outfit): Item[] {
  return [o.top, o.bottom, ...(o.outer ? [o.outer] : []), o.shoes, ...(o.belt ? [o.belt] : []), ...o.accessories];
}

/** Turns a set of wardrobe items into what the mannequin wears. */
export function lookFromItems(list: Item[]): Look {
  const look: Look = { accessories: [] };
  for (const it of list) {
    const piece = { kind: it.kind, hex: hexOf(it.color) };
    const cat = categoryOf(it.kind);
    if (cat === 'accessory') look.accessories.push(piece);
    else look[cat] = piece;
  }
  return look;
}
