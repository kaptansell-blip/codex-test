/**
 * Yüzü düz, cansız manken. Boy, kilo ve vücut tipine göre şekil alır;
 * kendisine verilen "look" içindeki kıyafetleri giyer.
 *
 * Tüm şekiller 200×400'lük bir koordinat sisteminde, parametrik olarak üretilir.
 * Hacim hissi için her parçanın üstüne yarı saydam bir gölge katmanı çizilir.
 */
import { memo, useMemo } from 'react';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { BodyShape, Look, SkinTone } from '@/lib/types';

type Props = {
  heightCm: number;
  weightKg: number;
  shape: BodyShape;
  tone: SkinTone;
  look?: Look;
  /** Kutunun yüksekliği (px). 190 cm bu yüksekliği tam doldurur. */
  height: number;
};

const SHAPES: Record<BodyShape, { s: number; c: number; w: number; h: number }> = {
  dik: { s: 1, c: 1, w: 1.02, h: 0.95 },
  kum: { s: 1, c: 1.02, w: 0.86, h: 1.02 },
  armut: { s: 0.94, c: 0.94, w: 0.92, h: 1.12 },
  elma: { s: 1, c: 1.06, w: 1.14, h: 0.98 },
  ters: { s: 1.12, c: 1.08, w: 0.95, h: 0.9 },
};

const SKIN: Record<SkinTone, string> = { sicak: '#E2CBAE', notr: '#DCD1C5', soguk: '#E3D3D2' };

const n = (v: number) => Math.round(v * 10) / 10;

function geometry(heightCm: number, weightKg: number, shape: BodyShape) {
  const m = SHAPES[shape];
  const bmi = weightKg / Math.pow(heightCm / 100, 2);
  const f = Math.max(0.78, Math.min(1.45, 0.82 + (bmi - 18) * 0.045));
  const S = 38 * Math.sqrt(f) * m.s;
  const C = 32 * f * m.c;
  const W = 25 * f * m.w;
  const H = 34 * f * m.h;
  const X = (dx: number) => n(100 + dx);
  const aw = 10.5 * Math.pow(f, 0.8);

  const leg = (sg: number, g: number, yEnd: number) => {
    const lx = 100 + sg * H * 0.47;
    const T = H * 0.53 + g;
    const K = 9.5 * Math.pow(f, 0.8) + g;
    const A = 5.5 + g;
    const o = lx + sg * T;
    const i = lx - sg * T;
    return `M ${n(o)} 196 Q ${n(o + sg)} 245 ${n(lx + sg * K)} 292 L ${n(lx + sg * A)} ${yEnd} L ${n(lx - sg * A)} ${yEnd} L ${n(lx - sg * K)} 292 Q ${n(i)} 245 ${n(i)} 206 Z`;
  };
  const arm = (sg: number, yEnd: number) =>
    `M ${X(sg * (S - 5))} 78 Q ${X(sg * (C + 9 * f))} 140 ${X(sg * (H + 7 * f))} ${yEnd}`;
  const panel = (sg: number, hem: number, hw: number) =>
    `M ${X(sg * (S + 4))} 74 Q ${X(sg * (S + 3))} 63 ${X(sg * 10)} 62 L ${X(sg * 3)} 118 L ${X(sg * 3)} ${hem} L ${X(sg * hw)} ${hem} L ${X(sg * (H + 6))} 196 Q ${X(sg * (W + 7))} 150 ${X(sg * (C + 5))} 106 Z`;

  const lxL = 100 - H * 0.47;
  const lxR = 100 + H * 0.47;
  return {
    f,
    aw,
    H,
    W,
    torso: `M ${X(-S)} 74 Q ${X(-S)} 64 ${X(-7)} 62 L ${X(7)} 62 Q ${X(S)} 64 ${X(S)} 74 L ${X(C)} 104 Q ${X(W + 2)} 128 ${X(W)} 150 Q ${X(H)} 168 ${X(H)} 192 L ${X(H - 3)} 214 L ${X(-H + 3)} 214 L ${X(-H)} 192 Q ${X(-H)} 168 ${X(-W)} 150 Q ${X(-W - 2)} 128 ${X(-C)} 104 Z`,
    legL: leg(-1, 0, 366),
    legR: leg(1, 0, 366),
    armL: arm(-1, 206),
    armR: arm(1, 206),
    footL: n(lxL - 3),
    footR: n(lxR + 3),
    pantsTop: `M ${X(-W - 2)} 146 L ${X(W + 2)} 146 Q ${X(H + 2)} 166 ${X(H + 2)} 198 L ${X(-H - 2)} 198 Q ${X(-H - 2)} 166 ${X(-W - 2)} 146 Z`,
    pantsL: leg(-1, 2.5, 364),
    pantsR: leg(1, 2.5, 364),
    skirt: `M ${X(-W - 2)} 146 L ${X(W + 2)} 146 Q ${X(H + 3)} 166 ${X(H + 4)} 196 L ${X(H + 16)} 330 L ${X(-H - 16)} 330 L ${X(-H - 4)} 196 Q ${X(-H - 3)} 166 ${X(-W - 2)} 146 Z`,
    top: `M ${X(-S - 2)} 75 Q ${X(-S - 1)} 64 ${X(-9)} 63 Q 100 71 ${X(9)} 63 Q ${X(S + 1)} 64 ${X(S + 2)} 75 L ${X(C + 2)} 106 Q ${X(W + 4)} 128 ${X(W + 2.5)} 150 Q ${X(H + 3)} 170 ${X(H + 3)} 198 L ${X(-H - 3)} 198 Q ${X(-H - 3)} 170 ${X(-W - 2.5)} 150 Q ${X(-W - 4)} 128 ${X(-C - 2)} 106 Z`,
    sleeveL: arm(-1, 194),
    sleeveR: arm(1, 194),
    shortL: `M ${X(-(S - 5))} 78 L ${X(-(S + 3))} 106`,
    shortR: `M ${X(S - 5)} 78 L ${X(S + 3)} 106`,
    collar: `M ${X(-9)} 63 L 100 76 L ${X(9)} 63`,
    beltX: n(100 - W - 3),
    beltW: n(2 * W + 6),
    panelL: (hem: number, hw: number) => panel(-1, hem, hw),
    panelR: (hem: number, hw: number) => panel(1, hem, hw),
    bootL: n(lxL - 3 - 9),
    bootR: n(lxR + 3 - 9),
    handL: n(100 - H - 7 * f),
    handR: n(100 + H + 7 * f),
  };
}

function MannequinImpl({ heightCm, weightKg, shape, tone, look, height }: Props) {
  const g = useMemo(() => geometry(heightCm, weightKg, shape), [heightCm, weightKg, shape]);
  const skin = SKIN[tone];
  const svgH = height * Math.max(0.7, Math.min(1.05, heightCm / 190));
  const top = look?.top;
  const bottom = look?.bottom;
  const outer = look?.outer;
  const shoes = look?.shoes;
  const coat = outer?.kind === 'coat';
  const hem = coat ? 305 : 214;
  const hw = coat ? g.H + 12 : g.H + 5;
  const acc = new Map((look?.accessories ?? []).map((a) => [a.kind, a.hex]));
  const line = 'rgba(28,27,26,0.18)';

  return (
    <Svg
      width={svgH / 2}
      height={svgH}
      viewBox="0 0 200 400"
      accessibilityLabel={`Manken, ${heightCm} santim, ${weightKg} kilo`}>
      <Defs>
        <LinearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#000" stopOpacity={0.16} />
          <Stop offset="0.35" stopColor="#fff" stopOpacity={0.1} />
          <Stop offset="0.6" stopColor="#fff" stopOpacity={0} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.2} />
        </LinearGradient>
        <RadialGradient id="head" cx="0.42" cy="0.38" r="0.7">
          <Stop offset="0" stopColor="#fff" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#000" stopOpacity={0.12} />
        </RadialGradient>
        <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000" stopOpacity={0.12} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </LinearGradient>
      </Defs>

      <Ellipse cx={100} cy={377} rx={56} ry={7} fill="url(#floor)" />

      {/* Gövde */}
      <G>
        <Path d={g.armL} stroke={skin} strokeWidth={g.aw} strokeLinecap="round" fill="none" />
        <Path d={g.armR} stroke={skin} strokeWidth={g.aw} strokeLinecap="round" fill="none" />
        <Path d={g.legL} fill={skin} />
        <Path d={g.legR} fill={skin} />
        <Path d={g.legL} fill="url(#shade)" />
        <Path d={g.legR} fill="url(#shade)" />
        <Ellipse cx={g.footL} cy={370} rx={9} ry={4.5} fill={skin} />
        <Ellipse cx={g.footR} cy={370} rx={9} ry={4.5} fill={skin} />
        <Rect x={93.5} y={46} width={13} height={20} rx={4} fill={skin} />
        <Rect x={93.5} y={46} width={13} height={20} rx={4} fill="url(#shade)" />
        <Ellipse cx={100} cy={32} rx={14.5} ry={18.5} fill={skin} />
        <Ellipse cx={100} cy={32} rx={14.5} ry={18.5} fill="url(#head)" />
        <Path d={g.torso} fill={skin} />
        <Path d={g.torso} fill="url(#shade)" />
      </G>

      {/* Alt */}
      {bottom?.kind === 'pants' && (
        <G>
          <Path d={g.pantsL} fill={bottom.hex} stroke={line} />
          <Path d={g.pantsR} fill={bottom.hex} stroke={line} />
          <Path d={g.pantsTop} fill={bottom.hex} />
          <Path d={g.pantsL} fill="url(#shade)" />
          <Path d={g.pantsR} fill="url(#shade)" />
        </G>
      )}
      {bottom?.kind === 'skirt' && (
        <G>
          <Path d={g.skirt} fill={bottom.hex} stroke={line} />
          <Path d={g.skirt} fill="url(#shade)" />
        </G>
      )}

      {/* Üst */}
      {top && (
        <G>
          {top.kind === 'tshirt' ? (
            <>
              <Path d={g.shortL} stroke={top.hex} strokeWidth={g.aw + 4} strokeLinecap="round" />
              <Path d={g.shortR} stroke={top.hex} strokeWidth={g.aw + 4} strokeLinecap="round" />
            </>
          ) : (
            <>
              <Path d={g.sleeveL} stroke={top.hex} strokeWidth={g.aw + 3} strokeLinecap="round" fill="none" />
              <Path d={g.sleeveR} stroke={top.hex} strokeWidth={g.aw + 3} strokeLinecap="round" fill="none" />
            </>
          )}
          <Path d={g.top} fill={top.hex} stroke={line} />
          <Path d={g.top} fill="url(#shade)" />
          {top.kind === 'shirt' && <Path d={g.collar} stroke="rgba(28,27,26,0.3)" strokeWidth={1.2} fill="none" />}
        </G>
      )}

      {/* Kemer */}
      {look?.belt && (
        <G>
          <Rect x={g.beltX} y={146} width={g.beltW} height={7} fill={look.belt.hex} />
          <Rect x={96} y={145} width={8} height={9} rx={1} fill="none" stroke="#B9A06A" strokeWidth={1.6} />
        </G>
      )}

      {/* Dış giyim */}
      {outer && (
        <G>
          <Path d={g.sleeveL} stroke={outer.hex} strokeWidth={g.aw + 6} strokeLinecap="round" fill="none" />
          <Path d={g.sleeveR} stroke={outer.hex} strokeWidth={g.aw + 6} strokeLinecap="round" fill="none" />
          <Path d={g.panelL(hem, hw)} fill={outer.hex} stroke="rgba(28,27,26,0.22)" />
          <Path d={g.panelR(hem, hw)} fill={outer.hex} stroke="rgba(28,27,26,0.22)" />
          <Path d={g.panelL(hem, hw)} fill="url(#shade)" />
          <Path d={g.panelR(hem, hw)} fill="url(#shade)" />
        </G>
      )}

      {/* Ayakkabı */}
      {shoes?.kind === 'boots' && (
        <G>
          <Rect x={g.bootL} y={328} width={18} height={40} rx={3} fill={shoes.hex} />
          <Rect x={g.bootR} y={328} width={18} height={40} rx={3} fill={shoes.hex} />
        </G>
      )}
      {shoes && (
        <G>
          <Ellipse cx={g.footL} cy={369} rx={11} ry={6} fill={shoes.hex} stroke="rgba(28,27,26,0.25)" />
          <Ellipse cx={g.footR} cy={369} rx={11} ry={6} fill={shoes.hex} stroke="rgba(28,27,26,0.25)" />
        </G>
      )}

      {/* Aksesuarlar */}
      {acc.has('hat') && (
        <G>
          <Ellipse cx={100} cy={19} rx={29} ry={5.5} fill={acc.get('hat')} stroke="rgba(28,27,26,0.25)" />
          <Path d="M86 19 Q86 3 100 3 Q114 3 114 19 Z" fill={acc.get('hat')} stroke="rgba(28,27,26,0.25)" />
          <Path d="M86.5 15 Q100 18 113.5 15" stroke="rgba(28,27,26,0.45)" strokeWidth={2.5} fill="none" />
        </G>
      )}
      {acc.has('earring') && (
        <G>
          <Ellipse cx={85.5} cy={40} rx={3} ry={3} fill="none" stroke={acc.get('earring')} strokeWidth={1.8} />
          <Ellipse cx={114.5} cy={40} rx={3} ry={3} fill="none" stroke={acc.get('earring')} strokeWidth={1.8} />
        </G>
      )}
      {acc.has('necklace') && (
        <G>
          <Path d="M91 63 Q100 84 109 63" stroke={acc.get('necklace')} strokeWidth={1.4} fill="none" />
          <Ellipse cx={100} cy={77} rx={2.4} ry={2.4} fill={acc.get('necklace')} />
        </G>
      )}
      {acc.has('watch') && (
        <Rect x={g.handL - 4} y={190} width={8} height={6} rx={1.5} fill={acc.get('watch')} stroke="rgba(28,27,26,0.4)" />
      )}
      {acc.has('bag') && (
        <G>
          <Path
            d={`M ${g.handR - 1} 207 Q ${g.handR + 5} 194 ${g.handR + 11} 207`}
            stroke="rgba(28,27,26,0.5)"
            strokeWidth={1.6}
            fill="none"
          />
          <Rect x={g.handR - 6} y={206} width={22} height={20} rx={3} fill={acc.get('bag')} stroke="rgba(28,27,26,0.3)" />
        </G>
      )}
    </Svg>
  );
}

export const Mannequin = memo(MannequinImpl);
