/**
 * "Tüm kıyafetleri mankene giydir": gardıroptaki her alt, üst ve dış giyim parçasını mankene
 * BİR KEZ giydirir (parça başına 2 kredi). Sonra her kombinasyon bu giydirmelerin
 * birleştirilmesiyle anında ve kredisiz oluşur. Yeni bir kıyafet eklenince yalnızca o giydirilir.
 */
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import { tap } from '@/components/ui';
import { categoryOf } from '@/lib/garments';
import { realModelFor } from '@/lib/real-model';
import type { Item } from '@/lib/types';
import { cacheKey, CREDITS_PER_PIECE, SECONDS_PER_PIECE, unrenderedPieces, USD_PER_CREDIT, wardrobePieces } from '@/lib/real-tryon';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

const minutesText = (steps: number) => {
  const m = Math.max(1, Math.round((steps * SECONDS_PER_PIECE) / 60));
  return m >= 60 ? `~${Math.floor(m / 60)} sa ${m % 60} dk` : `~${m} dk`;
};

async function fetchCredits(): Promise<number | null> {
  try {
    const res = await fetch('/api/credits');
    if (!res.ok) return null;
    const json = await res.json();
    return typeof json.credits === 'number' ? json.credits : null;
  } catch {
    return null;
  }
}

export function PrepareAll() {
  const p = usePalette();
  const { items, profile, renders, renderVersion, renderTryOn, cancelRenders } = useStore();
  const model = realModelFor(profile.gender, profile.heightCm, profile.weightKg);
  const pieces = wardrobePieces(items, profile.tryOnShoes);
  const piecesKey = pieces.map((i) => cacheKey(model.id, [i])).join(';');

  const [todo, setTodo] = useState<Item[] | null>(null);
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    let alive = true;
    unrenderedPieces(model.id, pieces).then((t) => alive && setTodo(t));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piecesKey, renderVersion]);

  const keys = new Set(pieces.map((i) => cacheKey(model.id, [i])));
  const busy = Object.entries(renders).filter(([k, v]) => keys.has(k) && (v === 'queued' || v === 'running')).length;
  const failed = Object.entries(renders).find(([k, v]) => keys.has(k) && typeof v === 'object');
  const cleaning = items.some((i) => i.cleaning);

  if (!pieces.length) return null;

  // "3 alt × 4 üst × 4 dış giyim = 48 kombin"
  const LABEL = { bottom: 'alt', top: 'üst', outer: 'dış giyim', shoes: 'ayakkabı' } as const;
  const counts = (['bottom', 'top', 'outer', 'shoes'] as const)
    .map((c) => ({ c, n: pieces.filter((i) => categoryOf(i.kind) === c).length }))
    .filter((x) => x.n > 0);
  const combos = counts.reduce((a, x) => a * x.n, 1);
  const formula = counts.map((x) => `${x.n} ${LABEL[x.c]}`).join(' × ');
  const missing = todo?.length ?? null;
  const done = missing === 0;

  const start = async () => {
    if (missing == null || missing === 0) return;
    tap();
    setChecking(true);
    const balance = await fetchCredits();
    setChecking(false);
    const credits = missing * CREDITS_PER_PIECE;
    const enough = balance == null || balance >= credits;
    const lines = [
      `${missing} kıyafet mankene birer kez giydirilecek.`,
      `Sonra ${formula} = ${combos} kombinin hepsi kredisiz, anında oluşur.`,
      '',
      `Kredi: ${credits} (~${(credits * USD_PER_CREDIT).toFixed(2)} $)`,
      `Süre: ${minutesText(missing)} (arka planda)`,
      balance != null ? `Hesabındaki kredi: ${balance}` : '',
      '',
      enough
        ? 'Uygulamayı kullanmaya devam edebilirsin. BASLAT penceresi açık ve telefon aynı Wi-Fi’da kalmalı. İstediğin an durdurabilirsin.'
        : `Kredin yetmiyor: ${credits - balance!} kredi eksik. Başlarsan kredin bitene kadar giydirir, sonra durur.`,
    ].filter((l, i, a) => l !== '' || (a[i - 1] ?? '') !== '');
    Alert.alert('Tüm kıyafetleri mankene giydir', lines.join('\n'), [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: enough ? 'Hazırla' : 'Yine de başla',
        onPress: () => todo?.forEach((it) => renderTryOn(model.id, [it])),
      },
    ]);
  };

  const stop = () =>
    Alert.alert('Durdurulsun mu?', 'Şu an giydirilen kombin bitince durur. Hazır olanlar kalır.', [
      { text: 'Devam et', style: 'cancel' },
      { text: 'Durdur', style: 'destructive', onPress: cancelRenders },
    ]);

  return (
    <View
      style={{
        gap: Space.sm,
        padding: Space.md,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: p.separator,
        backgroundColor: p.card,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Space.sm }}>
        <SymbolView name={done ? 'checkmark.circle.fill' : 'square.grid.3x3.fill'} size={24} tintColor={p.accent} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: p.text, fontWeight: '700', fontSize: 15 }}>
            {busy > 0 ? `Giydiriliyor… ${busy} kıyafet kaldı` : done ? 'Tüm kıyafetler mankende hazır' : 'Tüm kıyafetleri mankene giydir'}
          </Text>
          <Text style={{ color: p.textSecondary, fontSize: 13 }}>
            {formula} = {combos} kombin
            {missing == null
              ? ''
              : done
                ? ' · hepsi kredisiz, anında'
                : ` · ${missing} kıyafet giydirilecek: ${missing * CREDITS_PER_PIECE} kredi, ${minutesText(missing)}`}
          </Text>
        </View>
      </View>
      {cleaning && <Text style={{ color: p.textSecondary, fontSize: 13 }}>Fotoğrafı düzeltilen parçalar hazır olunca listeye eklenir.</Text>}
      {failed && busy === 0 && typeof failed[1] === 'object' && (
        <Text style={{ color: '#B3261E', fontSize: 13 }}>{failed[1].error}</Text>
      )}
      {busy > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={stop}
          style={({ pressed }) => ({
            minHeight: 44,
            borderRadius: Radius.sm,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: p.cardMuted,
            opacity: pressed ? 0.7 : 1,
          })}>
          <Text style={{ color: p.text, fontWeight: '600' }}>Durdur</Text>
        </Pressable>
      ) : (
        !done && (
          <Pressable
            accessibilityRole="button"
            disabled={missing == null || checking}
            onPress={start}
            style={({ pressed }) => ({
              minHeight: 44,
              borderRadius: Radius.sm,
              flexDirection: 'row',
              gap: 8,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: p.accent,
              opacity: pressed || missing == null ? 0.7 : 1,
            })}>
            {checking && <ActivityIndicator color={p.onAccent} size="small" />}
            <Text style={{ color: p.onAccent, fontWeight: '700' }}>Hepsini giydir</Text>
          </Pressable>
        )
      )}
    </View>
  );
}
