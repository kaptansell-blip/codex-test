import type { Item } from './types';

/**
 * İlk açılışta gösterilen örnek gardırop. Kullanıcı kendi parçalarını
 * ekledikçe bunları silebilir.
 */
const raw: Omit<Item, 'createdAt'>[] = [
  { id: 's-krem-kazak', name: 'Krem triko kazak', kind: 'sweater', color: 'krem', warmth: 3, formality: 2, long: true },
  { id: 's-bordo-kazak', name: 'Bordo balıkçı yaka', kind: 'sweater', color: 'bordo', warmth: 3, formality: 2, long: true },
  { id: 's-siyah-triko', name: 'Siyah ince triko', kind: 'sweater', color: 'siyah', warmth: 2, formality: 3, long: true },
  { id: 's-beyaz-gomlek', name: 'Beyaz gömlek', kind: 'shirt', color: 'beyaz', warmth: 1, formality: 3, long: true },
  { id: 's-mavi-gomlek', name: 'Açık mavi gömlek', kind: 'shirt', color: 'acikmavi', warmth: 1, formality: 3, long: true },
  { id: 's-beyaz-tisort', name: 'Beyaz tişört', kind: 'tshirt', color: 'beyaz', warmth: 1, formality: 1, long: false },
  { id: 's-adacayi-tisort', name: 'Adaçayı tişört', kind: 'tshirt', color: 'adacayi', warmth: 1, formality: 1, long: false, sporty: true },

  { id: 's-jean', name: 'Lacivert jean', kind: 'pants', color: 'denim', warmth: 2, formality: 1, long: true },
  { id: 's-gri-pantolon', name: 'Gri kumaş pantolon', kind: 'pants', color: 'gri', warmth: 2, formality: 3, long: true },
  { id: 's-bej-pantolon', name: 'Bej keten pantolon', kind: 'pants', color: 'bej', warmth: 1, formality: 2, long: true },
  { id: 's-siyah-pantolon', name: 'Siyah pantolon', kind: 'pants', color: 'siyah', warmth: 2, formality: 3, long: true },
  { id: 's-esofman', name: 'Gri eşofman altı', kind: 'pants', color: 'gri', warmth: 2, formality: 1, long: true, sporty: true },
  { id: 's-pileli-etek', name: 'Siyah uzun pileli etek', kind: 'skirt', color: 'siyah', warmth: 2, formality: 2, long: true },

  { id: 's-bej-kaban', name: 'Bej kaşe kaban', kind: 'coat', color: 'camel', warmth: 3, formality: 3, long: true },
  { id: 's-siyah-kaban', name: 'Siyah uzun kaban', kind: 'coat', color: 'siyah', warmth: 3, formality: 3, long: true },
  { id: 's-blazer', name: 'Lacivert blazer', kind: 'jacket', color: 'lacivert', warmth: 2, formality: 3, long: true },
  { id: 's-deri-ceket', name: 'Kahve deri ceket', kind: 'jacket', color: 'kahve', warmth: 2, formality: 1, long: true },

  { id: 's-kahve-bot', name: 'Kahve deri bot', kind: 'boots', color: 'kahve', warmth: 3, formality: 2, long: false },
  { id: 's-sneaker', name: 'Beyaz sneaker', kind: 'shoes', color: 'beyaz', warmth: 1, formality: 1, long: false, sporty: true },
  { id: 's-siyah-loafer', name: 'Siyah loafer', kind: 'shoes', color: 'siyah', warmth: 2, formality: 3, long: false },
  { id: 's-kahve-loafer', name: 'Kahve loafer', kind: 'shoes', color: 'kahve', warmth: 2, formality: 3, long: false },

  { id: 's-kahve-kemer', name: 'Kahve deri kemer', kind: 'belt', color: 'kahve', warmth: 1, formality: 2, long: false },
  { id: 's-siyah-kemer', name: 'Siyah ince kemer', kind: 'belt', color: 'siyah', warmth: 1, formality: 3, long: false },

  { id: 's-altin-kupe', name: 'Altın halka küpe', kind: 'earring', color: 'altin', warmth: 1, formality: 2, long: false },
  { id: 's-inci-kupe', name: 'İnci küpe', kind: 'earring', color: 'inci', warmth: 1, formality: 3, long: false },
  { id: 's-altin-kolye', name: 'İnce altın kolye', kind: 'necklace', color: 'altin', warmth: 1, formality: 2, long: false },
  { id: 's-saat', name: 'Çelik saat', kind: 'watch', color: 'gumus', warmth: 1, formality: 3, long: false },
  { id: 's-hasir-sapka', name: 'Hasır şapka', kind: 'hat', color: 'bej', warmth: 1, formality: 1, long: false },
  { id: 's-taba-canta', name: 'Taba deri çanta', kind: 'bag', color: 'taba', warmth: 1, formality: 2, long: false },
];

export const SAMPLE_WARDROBE: Item[] = raw.map((r) => ({ ...r, createdAt: '2026-01-01T00:00:00.000Z' }));
