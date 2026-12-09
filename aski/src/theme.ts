import { Platform, useColorScheme } from 'react-native';

const light = {
  background: '#F7F5F1',
  card: '#FFFFFF',
  cardMuted: '#F2EEE8',
  stage: '#EFEAE3',
  text: '#1C1B1A',
  textSecondary: '#6B6660',
  separator: '#E6E1DA',
  border: '#D9D3CA',
  accent: '#7A2E52',
  accentSoft: '#F5E9EF',
  accentText: '#5C2140',
  onAccent: '#FFFFFF',
  inverse: '#1C1B1A',
  onInverse: '#FFFFFF',
  success: '#2E5A3E',
};

export type Palette = typeof light;

const dark: Palette = {
  background: '#121110',
  card: '#1E1C1A',
  cardMuted: '#2A2724',
  stage: '#26231F',
  text: '#F4F1EC',
  textSecondary: '#ABA49A',
  separator: '#33302C',
  border: '#46413B',
  accent: '#C9789F',
  accentSoft: '#3A2430',
  accentText: '#F0C6DA',
  onAccent: '#1C1B1A',
  inverse: '#F4F1EC',
  onInverse: '#1C1B1A',
  success: '#8FC7A0',
};

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif' },
  default: { sans: 'normal', serif: 'serif' },
  web: { sans: 'system-ui, sans-serif', serif: "Georgia, 'Times New Roman', serif" },
})!;

export const Radius = { sm: 10, md: 14, lg: 20, xl: 24 };
export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
