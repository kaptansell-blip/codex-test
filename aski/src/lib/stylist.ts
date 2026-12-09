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
import { COLORS, colorInfo, hexOf, hueDistance, lightness } from './colors';
import { categoryOf } from './garments';
import type { Item, Look, Occasion, Profile, WearRecord, Weather } from './types';

export type Request = {
  occasion: Occasion;
  wantsLong: boolean;
  /** İstenen renk aileleri (ör. "siyah bir şey") */
  colors: string[];
  palette?: 'dark' | 'light' | 'colorful';
  comfy: boolean;
  dressy: boolean;
  /** Kullanıcıya "şunu anladım" diye gösterilen etiketler */
  understood: string[];
  /** Metinden hiçbir şey anlaşılamadıysa true */
  unclear: boolean;
};

export function simpleRequest(occasion: Occasion): Request {
  return { occasion, wantsLong: false, colors: [], comfy: false, dressy: false, understood: [], unclear: false };
}

export type Outfit = {
  key: string;
  top: Item;
  bottom: Item;
  /** Gardıropta ayakkabı yoksa boş kalır */
  shoes?: Item;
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
  party: 'Gece için hazır',
  formal: 'Davet şıklığı',
  date: 'Randevu şıklığı',
  sport: 'Spora hazır',
  summer: 'Yaz esintisi',
};

export const OCCASION_LABELS: Record<Occasion, string> = {
  casual: 'Günlük',
  office: 'Ofis',
  evening: 'Akşam yemeği',
  party: 'Gece / kulüp',
  formal: 'Düğün / davet',
  date: 'Randevu',
  sport: 'Spor',
  summer: 'Yazlık',
};

const TARGET_FORMALITY: Record<Occasion, number> = {
  casual: 1.4,
  office: 2.7,
  evening: 2.6,
  party: 2.0,
  formal: 3,
  date: 2.3,
  sport: 1,
  summer: 1.3,
};

/** Türkçe karakterleri sadeleştirir: "Düğün" → "dugun" (klavyesi Türkçe olmayanlar için) */
function plain(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u');
}

/** Sırası önemli: daha özel ortamlar önce denenir. */
const OCCASION_WORDS: [Occasion, RegExp][] = [
  ['party', /(club|klub|kulup|kulub|parti|party|disko|disco|gece hayat|eglence|dans|\bbar\b|konser|festival|rave|after)/],
  ['formal', /(dugun|nisan|nikah|gala|davet|resepsiyon|mezuniyet|balo|wedding|kina|cenaze|bayram)/],
  ['date', /(randevu|\bdate\b|sevgili|romantik|ilk bulusma|flort)/],
  ['sport', /(spor|\bgym\b|fitness|kosu|yuruyus|antrenman|pilates|yoga|\brun\b|bisiklet|tenis|futbol|hali saha|dag|kamp)/],
  ['office', /(\bis\b|\bise\b|\biste\b|isyeri|toplanti|ofis|office|sunum|mulakat|gorusme|meeting|\bwork\b|interview|sirket|patron|musteri|okul|universite|ders)/],
  ['evening', /(aksam|yemek|restoran|dinner|gece|tiyatro|opera)/],
  ['summer', /(yaz|plaj|beach|deniz|tatil|havuz|keten|sicak|tropik)/],
  ['casual', /(rahat|gunluk|gezme|kahve|alisveris|\bavm\b|sinema|arkadas|casual|piknik|park|brunch|kahvalti)/],
];

export function parseRequest(text: string, fallback: Occasion = 'casual'): Request {
  const lower = text.toLocaleLowerCase('tr');
  const t = plain(text);
  const understood: string[] = [];

  let occasion: Occasion = fallback;
  let found = false;
  for (const [o, re] of OCCASION_WORDS) {
    if (re.test(t)) {
      occasion = o;
      found = true;
      break;
    }
  }
  if (found) understood.push(OCCASION_LABELS[occasion]);

  const wantsLong = /(uzun|kapali|dekoltesiz|bol kesim|mini olmasin|kisa olmasin)/.test(t);
  if (wantsLong) understood.push('Uzun kesim');

  const comfy = /(rahat|comfortable|salas|bol|yumusak)/.test(t);
  if (comfy) understood.push('Rahat');
  // "şık" sadeleştirilince başka bir kelimeye dönüştüğü için Türkçe haliyle aranır
  const dressy = /(şık|zarif|elegant|havalı|gösterişli|iddialı|dikkat çek)/.test(lower) || /(havali|gosterisli|iddiali|dikkat cek)/.test(t);
  if (dressy) understood.push('Şık');

  let palette: Request['palette'];
  if (/(koyu|karanlik|dark|siyah agirlik)/.test(t)) palette = 'dark';
  else if (/(acik renk|pastel|light|aydinlik)/.test(t)) palette = 'light';
  else if (/(renkli|canli|neseli|colorful|cicek)/.test(t)) palette = 'colorful';
  if (palette) understood.push(palette === 'dark' ? 'Koyu tonlar' : palette === 'light' ? 'Açık tonlar' : 'Renkli');

  const colors: string[] = [];
  for (const c of COLORS) {
    if (c.metal) continue;
    const name = plain(c.name);
    // "kahve" tek başına içecek de olabilir; renk için "kahverengi / kahve rengi" aranır
    const re = c.id === 'kahve' ? /kahve ?rengi/ : new RegExp(`(^|[^a-z])${name}`);
    if (re.test(t) && !colors.includes(c.family)) {
      colors.push(c.family);
      understood.push(c.name);
    }
  }

  const unclear = text.trim().length > 0 && understood.length === 0;
  return { occasion, wantsLong, colors, palette, comfy, dressy, understood, unclear };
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
  const occ = ctx.request.occasion;
  const target = Math.max(1, Math.min(3, TARGET_FORMALITY[occ] + (ctx.request.comfy ? -0.6 : 0) + (ctx.request.dressy ? 0.5 : 0)));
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

  const avgL = (lTop + lBottom + lightness(hexOf(shoes.color))) / 3;

  // --- Akşam: koyu tonlar ---
  if (ctx.request.occasion === 'evening') {
    if (avgL < 0.35) {
      score += 1.2;
      reasons.push({ w: 1.15, text: 'Koyu tonlar akşam ışığında daha şık ve derin durur.' });
    }
    if (shoes.kind === 'boots') score -= 0.7;
  }

  // --- Gece / kulüp ---
  if (occ === 'party') {
    if (avgL < 0.35) {
      score += 1.3;
      reasons.push({ w: 1.3, text: 'Gece ortamında koyu tonlar ve tek bir canlı vurgu en iyi sonucu verir.' });
    }
    if (uniqueAccentFamilies.size === 1) score += 0.5;
    if (outer && outer.kind === 'jacket' && outer.formality <= 2 && ['brown', 'black'].includes(colorInfo(outer.color).family)) {
      score += 0.9;
      reasons.push({ w: 1.2, text: `${outer.name} gece havasına cool bir dokunuş katıyor.` });
    }
    if (top.kind === 'sweater' && top.warmth >= 3) score -= 1;
  }

  // --- Düğün / davet ---
  if (occ === 'formal') {
    if (top.kind === 'tshirt') score -= 3;
    if (shoes.formality < 2) score -= 3;
    if (outer && outer.formality >= 3) {
      score += 0.8;
      reasons.push({ w: 1.1, text: `${outer.name} davette kombini tamamlayan şık bir katman.` });
    }
  }

  // --- Randevu ---
  if (occ === 'date' && uniqueAccentFamilies.size === 1) {
    score += 0.6;
    reasons.push({ w: 1.25, text: 'Tek bir renk vurgusu randevuda dikkat çeker ama abartılı durmaz.' });
  }

  // --- Spor ---
  if (occ === 'sport') {
    if (shoes.formality > 1 || shoes.kind === 'boots') score -= 4;
    if (top.kind === 'tshirt') {
      score += 1;
      reasons.push({ w: 1.3, text: 'Spor için nefes alan bir tişört ve sneaker.' });
    } else score -= 1.5;
    if (outer && outer.formality > 1) score -= 2;
    if (bottom.formality > 1) score -= 1.5;
    const sportyCount = core.filter((p) => p.sporty).length;
    score += sportyCount * 1.2;
    if (bottom.sporty) reasons.push({ w: 1.25, text: `${bottom.name} hareket etmeni kolaylaştırır.` });
  } else {
    // Spor parçalar spor dışı ortamlarda pek önerilmez
    score -= core.filter((p) => p.sporty && p.kind !== 'shoes' && p.kind !== 'tshirt').length * 1.5;
  }

  // --- Renk istekleri ---
  for (const fam of ctx.request.colors) {
    const hit = pieces.find((p) => colorInfo(p.color).family === fam);
    if (hit) {
      score += 1.6;
      reasons.push({ w: 2, text: `İstediğin gibi ${colorInfo(hit.color).name.toLocaleLowerCase('tr')} renk: ${hit.name.toLocaleLowerCase('tr')}.` });
    } else score -= 1;
  }
  if (ctx.request.palette === 'dark') {
    if (avgL < 0.35) {
      score += 1.2;
      reasons.push({ w: 1.9, text: 'İstediğin gibi koyu tonlarda bir kombin.' });
    } else score -= 1;
  } else if (ctx.request.palette === 'light') {
    if (avgL > 0.6) {
      score += 1.2;
      reasons.push({ w: 1.9, text: 'İstediğin gibi açık tonlarda bir kombin.' });
    } else score -= 1;
  } else if (ctx.request.palette === 'colorful') {
    if (uniqueAccentFamilies.size >= 1) {
      score += 1.2;
      reasons.push({ w: 1.9, text: 'İstediğin gibi renkli bir dokunuş var.' });
    } else score -= 1.2;
  }
  if (ctx.request.comfy && shoes.formality === 1) score += 0.5;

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
  if (ctx.request.occasion === 'sport') return { items, reasons };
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
  if (!tops.length || !bottoms.length) return [];
  // Ayakkabı fotoğrafı yoksa da kombin önerilir; puanlama için nötr bir ayakkabı varsayılır.
  const NO_SHOES: Item = { id: '-', name: '', kind: 'shoes', color: 'gri', warmth: 2, formality: 2, long: false, createdAt: '' };
  const shoeOptions = shoes.length ? shoes : [NO_SHOES];

  const since = new Date(today);
  since.setDate(since.getDate() - 3);
  const recentIds = new Set(history.filter((h) => new Date(h.date) >= since).flatMap((h) => h.itemIds));
  const ctx: Ctx = { weather, request, profile, recentIds };

  const results: Outfit[] = [];
  const outerOptions: (Item | undefined)[] = [undefined, ...outers];
  for (const top of tops)
    for (const bottom of bottoms)
      for (const shoe of shoeOptions)
        for (const outer of outerOptions) {
          const base = scoreBase(top, bottom, shoe, outer, ctx);
          const belt = request.occasion === 'sport' ? { bonus: 0 } as ReturnType<typeof pickBelt> : pickBelt(bottom, shoe, belts);
          const reasons = [...base.reasons];
          if (belt.reason) reasons.push({ w: 1, text: belt.reason });
          const key = [top.id, bottom.id, shoe.id, outer?.id ?? '-'].join('|');
          const liked = feedback.get(key);
          const fbScore = liked === true ? 1.5 : liked === false ? -4 : 0;
          results.push({
            key,
            top,
            bottom,
            shoes: shoe === NO_SHOES ? undefined : shoe,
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
    const formality = (o.top.formality + o.bottom.formality + (o.shoes?.formality ?? 2)) / 3;
    const acc = pickAccessories(accs, ctx, formality);
    o.accessories = acc.items;
    o.reasons = [...o.reasons, ...acc.reasons].slice(0, 4);
    diverse.push(o);
    if (diverse.length >= 8) break;
  }
  return diverse;
}

export function outfitItems(o: Outfit): Item[] {
  return [o.top, o.bottom, ...(o.outer ? [o.outer] : []), ...(o.shoes ? [o.shoes] : []), ...(o.belt ? [o.belt] : []), ...o.accessories];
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
