export type GarmentKind =
  | 'tshirt'
  | 'shirt'
  | 'sweater'
  | 'pants'
  | 'skirt'
  | 'coat'
  | 'jacket'
  | 'shoes'
  | 'boots'
  | 'belt'
  | 'hat'
  | 'earring'
  | 'necklace'
  | 'watch'
  | 'bag';

export type Category = 'top' | 'bottom' | 'outer' | 'shoes' | 'belt' | 'accessory';

/** 1 = ince/hafif, 2 = orta, 3 = kalın/sıcak tutan */
export type Warmth = 1 | 2 | 3;
/** 1 = günlük, 2 = smart, 3 = şık/resmi */
export type Formality = 1 | 2 | 3;

export type Item = {
  id: string;
  name: string;
  kind: GarmentKind;
  /** ColorId from colors.ts */
  color: string;
  warmth: Warmth;
  formality: Formality;
  /** Uzun kol (üstlerde) veya uzun boy (altlarda) */
  long: boolean;
  /** Spor giyim (eşofman, spor ayakkabı, tayt…) */
  sporty?: boolean;
  photoUri?: string;
  /** Fotoğraf arka planda düzeltilmeyi bekliyor */
  cleaning?: boolean;
  /** Düzeltme başarısız olduysa nedeni */
  cleanError?: string;
  /** Fotoğraf her değiştiğinde artar; eski giydirmeler yeni fotoğrafla karışmasın diye */
  photoRev?: number;
  /** Renk fotoğraftan otomatik bulundu; düzeltilmiş fotoğrafla bir kez daha kontrol edilir */
  autoColor?: boolean;
  createdAt: string;
};

export type Gender = 'kadin' | 'erkek';
export type SkinTone = 'sicak' | 'notr' | 'soguk';

export type Profile = {
  heightCm: number;
  weightKg: number;
  gender: Gender;
  tone: SkinTone;
  styles: string[];
  closetMaterial: ClosetMaterial;
  /** Deneme: ayakkabıyı da mankene giydir (FASHN'da her zaman iyi sonuç vermeyebilir) */
  tryOnShoes?: boolean;
};

export type ClosetMaterial = 'ceviz' | 'mese' | 'siyah' | 'beyaz';

export type WearRecord = { date: string; itemIds: string[] };

/** Mankende giydirilmiş ve saklanan bir kombin (favori ya da giyildi geçmişi) */
export type SavedLook = {
  id: string;
  itemIds: string[];
  modelId: string;
  /** Giydirme kaydı anahtarı (manken + parçalar + fotoğraf sürümleri) */
  key?: string;
  /** Uygulamanın kalıcı klasöründeki fotoğraf */
  imageUri: string;
  /** Son kaydedilme/giyilme tarihi (ISO) */
  date: string;
  favorite: boolean;
  worn: boolean;
};

export type Occasion = 'casual' | 'office' | 'evening' | 'party' | 'formal' | 'date' | 'sport' | 'summer';

export type Weather = {
  tempC: number;
  description: string;
  rainy: boolean;
  /** true when the value is a fallback sample, not live data */
  sample: boolean;
};

export type DayForecast = { date: string; maxC: number; description: string; rainy: boolean };

/** What the mannequin should wear */
export type Look = {
  top?: { kind: GarmentKind; hex: string };
  bottom?: { kind: GarmentKind; hex: string };
  outer?: { kind: GarmentKind; hex: string };
  shoes?: { kind: GarmentKind; hex: string };
  belt?: { kind: GarmentKind; hex: string };
  accessories: { kind: GarmentKind; hex: string }[];
};
