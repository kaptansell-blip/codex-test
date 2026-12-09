import type { Category, GarmentKind } from './types';

export const GARMENT_KINDS: { kind: GarmentKind; label: string; category: Category }[] = [
  { kind: 'tshirt', label: 'Tişört', category: 'top' },
  { kind: 'shirt', label: 'Gömlek', category: 'top' },
  { kind: 'sweater', label: 'Kazak', category: 'top' },
  { kind: 'pants', label: 'Pantolon', category: 'bottom' },
  { kind: 'skirt', label: 'Etek', category: 'bottom' },
  { kind: 'coat', label: 'Kaban', category: 'outer' },
  { kind: 'jacket', label: 'Ceket', category: 'outer' },
  { kind: 'shoes', label: 'Ayakkabı', category: 'shoes' },
  { kind: 'boots', label: 'Bot', category: 'shoes' },
  { kind: 'belt', label: 'Kemer', category: 'belt' },
  { kind: 'hat', label: 'Şapka', category: 'accessory' },
  { kind: 'earring', label: 'Küpe', category: 'accessory' },
  { kind: 'necklace', label: 'Kolye', category: 'accessory' },
  { kind: 'watch', label: 'Saat', category: 'accessory' },
  { kind: 'bag', label: 'Çanta', category: 'accessory' },
];

export function categoryOf(kind: GarmentKind): Category {
  return GARMENT_KINDS.find((g) => g.kind === kind)?.category ?? 'accessory';
}

export function kindLabel(kind: GarmentKind): string {
  return GARMENT_KINDS.find((g) => g.kind === kind)?.label ?? kind;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  top: 'Üst',
  bottom: 'Alt',
  outer: 'Dış giyim',
  shoes: 'Ayakkabı',
  belt: 'Kemer',
  accessory: 'Aksesuar',
};

export const CATEGORY_ORDER: Category[] = ['top', 'bottom', 'outer', 'shoes', 'belt', 'accessory'];
