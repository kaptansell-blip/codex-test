import { Image } from 'expo-image';
import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { hexOf } from '@/lib/colors';
import type { GarmentKind, Item } from '@/lib/types';

const LINE = 'rgba(28,27,26,0.4)';

function Shape({ kind, hex }: { kind: GarmentKind; hex: string }) {
  switch (kind) {
    case 'sweater':
      return (
        <>
          <Path d="M23 9 L12 14 L6 50 L13 51 L18 28 L18 57 L46 57 L46 28 L51 51 L58 50 L52 14 L41 9 Q32 16 23 9 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M18 53 L46 53" stroke="rgba(28,27,26,0.25)" strokeWidth={1.5} />
        </>
      );
    case 'tshirt':
      return <Path d="M23 10 L14 14 L6 24 L13 30 L18 26 L18 56 L46 56 L46 26 L51 30 L58 24 L50 14 L41 10 Q32 18 23 10 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />;
    case 'shirt':
      return (
        <>
          <Path d="M24 8 L12 13 L6 50 L13 51 L18 28 L18 57 L46 57 L46 28 L51 51 L58 50 L52 13 L40 8 L32 14 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M24 8 L28 17 L32 14 L36 17 L40 8 M32 14 L32 57" fill="none" stroke="rgba(28,27,26,0.35)" strokeWidth={1.5} strokeLinejoin="round" />
        </>
      );
    case 'pants':
      return (
        <>
          <Path d="M20 7 L44 7 L47 58 L35 58 L32 22 L29 58 L17 58 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M20 12 L44 12" stroke="rgba(28,27,26,0.3)" strokeWidth={1.5} />
        </>
      );
    case 'skirt':
      return <Path d="M22 8 L42 8 L53 58 L11 58 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />;
    case 'coat':
      return (
        <>
          <Path d="M23 5 L12 9 L6 54 L13 55 L17 26 L17 61 L47 61 L47 26 L51 55 L58 54 L52 9 L41 5 L32 22 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M32 22 L32 61 M23 5 L28 24 M41 5 L36 24" fill="none" stroke="rgba(28,27,26,0.3)" strokeWidth={1.5} />
        </>
      );
    case 'jacket':
      return (
        <>
          <Path d="M23 8 L12 12 L6 48 L13 49 L17 27 L17 52 L47 52 L47 27 L51 49 L58 48 L52 12 L41 8 L32 28 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M23 8 L27 26 L32 28 M41 8 L37 26 L32 28 M32 28 L32 52" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth={1.5} />
        </>
      );
    case 'shoes':
      return <Path d="M7 44 L7 30 Q7 25 12 25 L24 25 L31 34 L52 38 Q58 40 58 46 L58 48 L7 48 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />;
    case 'boots':
      return <Path d="M15 8 L31 8 L31 36 L50 40 Q57 42 57 48 L57 54 L15 54 Z" fill={hex} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />;
    case 'hat':
      return (
        <>
          <Ellipse cx={32} cy={42} rx={27} ry={8} fill={hex} stroke={LINE} strokeWidth={1.5} />
          <Path d="M19 42 Q19 20 32 20 Q45 20 45 42 Z" fill={hex} stroke={LINE} strokeWidth={1.5} />
        </>
      );
    case 'belt':
      return (
        <>
          <Rect x={4} y={27} width={56} height={10} rx={2} fill={hex} stroke={LINE} strokeWidth={1.5} />
          <Rect x={24} y={23} width={13} height={18} rx={2} fill="none" stroke="#B9A06A" strokeWidth={2.5} />
        </>
      );
    case 'earring':
      return (
        <>
          <Circle cx={21} cy={34} r={9} fill="none" stroke={hex} strokeWidth={3.5} />
          <Circle cx={43} cy={34} r={9} fill="none" stroke={hex} strokeWidth={3.5} />
        </>
      );
    case 'necklace':
      return (
        <>
          <Path d="M13 12 Q32 46 51 12" fill="none" stroke={hex} strokeWidth={2.5} />
          <Circle cx={32} cy={40} r={5} fill={hex} stroke="rgba(28,27,26,0.35)" />
        </>
      );
    case 'watch':
      return (
        <>
          <Rect x={25} y={5} width={14} height={54} rx={4} fill={hex} stroke={LINE} strokeWidth={1.5} />
          <Circle cx={32} cy={32} r={12} fill="#F7F5F1" stroke="rgba(28,27,26,0.55)" strokeWidth={2} />
          <Path d="M32 25 L32 32 L37 35" fill="none" stroke="#1C1B1A" strokeWidth={1.8} strokeLinecap="round" />
        </>
      );
    case 'bag':
      return (
        <>
          <Path d="M22 26 Q22 10 32 10 Q42 10 42 26" fill="none" stroke="rgba(28,27,26,0.55)" strokeWidth={2.5} />
          <Rect x={11} y={24} width={42} height={32} rx={5} fill={hex} stroke={LINE} strokeWidth={1.5} />
        </>
      );
  }
}

/** Kıyafetin çizimi; parçanın fotoğrafı varsa fotoğrafı gösterir. */
function GarmentIconImpl({ item, kind, colorId, size = 48 }: { item?: Item; kind?: GarmentKind; colorId?: string; size?: number }) {
  if (item?.photoUri) {
    return (
      <Image
        source={{ uri: item.photoUri }}
        style={{ width: size, height: size, borderRadius: size * 0.18 }}
        contentFit="cover"
        accessibilityIgnoresInvertColors
      />
    );
  }
  const k = item?.kind ?? kind ?? 'tshirt';
  const hex = hexOf(item?.color ?? colorId ?? 'beyaz');
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Shape kind={k} hex={hex} />
      </Svg>
    </View>
  );
}

export const GarmentIcon = memo(GarmentIconImpl);
