/**
 * "Önceden hazırla" düğmesi: birkaç kombini tek dokunuşla arka plandaki giydirme
 * kuyruğuna ekler. Hazır olanları atlar, kalan parça sayısına göre kredi/süre söyler.
 */
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { tap } from '@/components/ui';
import { realModelFor } from '@/lib/real-model';
import { cacheKey, CREDITS_PER_PIECE, piecesToRender, SECONDS_PER_PIECE, tryOnCandidates, USD_PER_CREDIT } from '@/lib/real-tryon';
import type { Item } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

export function PrepareButton({ outfits, label }: { outfits: Item[][]; label: string }) {
  const p = usePalette();
  const { profile, renders, renderVersion, renderTryOn } = useStore();
  const model = realModelFor(profile.gender, profile.heightCm, profile.weightKg);

  // Aynı kombin iki kez sayılmasın; fotoğrafı hâlâ düzeltilen parçası olanlar beklesin.
  const seen = new Set<string>();
  const list = outfits
    .map((o) => tryOnCandidates(o, profile.tryOnShoes))
    .filter((pcs) => pcs.length && !pcs.some((i) => i.cleaning))
    .filter((pcs) => {
      const k = cacheKey(model.id, pcs);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  const listKey = list.map((pcs) => cacheKey(model.id, pcs)).join(';');

  const [missing, setMissing] = useState<number[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all(list.map((pcs) => piecesToRender(model.id, pcs))).then((m) => alive && setMissing(m));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, renderVersion]);

  const busy = list.filter((pcs) => {
    const s = renders[cacheKey(model.id, pcs)];
    return s === 'queued' || s === 'running';
  }).length;
  const todo = list.filter((_, i) => (missing[i] ?? 0) > 0);
  const pieces = missing.reduce((a, b) => a + b, 0);
  const ready = list.length - todo.length;

  if (!list.length) return null;

  const start = () => {
    tap();
    const credits = pieces * CREDITS_PER_PIECE;
    const minutes = Math.max(1, Math.round((pieces * SECONDS_PER_PIECE) / 60));
    Alert.alert(
      label,
      `${todo.length} kombin sıraya girecek (${pieces} parça).\nToplam ${credits} FASHN kredisi (~${(credits * USD_PER_CREDIT).toFixed(2)} $), yaklaşık ${minutes} dakika.\n\nUygulamayı kullanmaya devam edebilirsin; her kombin hazır oldukça görünür.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Hazırla', onPress: () => list.forEach((pcs, i) => (missing[i] ?? 0) > 0 && renderTryOn(model.id, pcs)) },
      ]
    );
  };

  const done = todo.length === 0;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={done || busy > 0}
      onPress={start}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: Space.sm,
        padding: Space.md,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: p.separator,
        backgroundColor: p.card,
        opacity: pressed ? 0.7 : 1,
      })}>
      <SymbolView name={done ? 'checkmark.circle.fill' : 'arrow.down.circle'} size={22} tintColor={p.accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontWeight: '700', fontSize: 15 }}>
          {busy > 0 ? `Hazırlanıyor… (${busy} kombin sırada)` : done ? 'Hepsi hazır' : label}
        </Text>
        <Text style={{ color: p.textSecondary, fontSize: 13 }}>
          {done
            ? `${list.length} kombin mankende hazır; anında açılır.`
            : `${ready}/${list.length} hazır · kalan ${pieces * CREDITS_PER_PIECE} kredi, ~${Math.max(1, Math.round((pieces * SECONDS_PER_PIECE) / 60))} dk`}
        </Text>
      </View>
    </Pressable>
  );
}
