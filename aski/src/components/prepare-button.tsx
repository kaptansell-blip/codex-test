/**
 * "Önceden hazırla" düğmesi: birkaç kombini tek dokunuşla arka plandaki giydirme
 * kuyruğuna ekler. Hazır olanları atlar, kalan parça sayısına göre kredi/süre söyler.
 */
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { tap } from '@/components/ui';
import { realModelFor } from '@/lib/real-model';
import { cacheKey, CREDITS_PER_PIECE, SECONDS_PER_PIECE, tryOnCandidates, unrenderedPieces, USD_PER_CREDIT } from '@/lib/real-tryon';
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

  // Her kıyafet bir kez giydirilir; ortak parçalar bir kez sayılır.
  const unique = [...new Map(list.flat().map((i) => [i.id, i])).values()];
  const [missingItems, setMissingItems] = useState<Item[]>([]);
  useEffect(() => {
    let alive = true;
    unrenderedPieces(model.id, unique).then((m) => alive && setMissingItems(m));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, renderVersion]);

  const missingIds = new Set(missingItems.map((i) => i.id));
  const busy = missingItems.filter((i) => {
    const s = renders[cacheKey(model.id, [i])];
    return s === 'queued' || s === 'running';
  }).length;
  const todo = list.filter((pcs) => pcs.some((i) => missingIds.has(i.id)));
  const pieces = missingItems.length;
  const ready = list.length - todo.length;

  if (!list.length) return null;

  const start = () => {
    tap();
    const credits = pieces * CREDITS_PER_PIECE;
    const minutes = Math.max(1, Math.round((pieces * SECONDS_PER_PIECE) / 60));
    Alert.alert(
      label,
      `${pieces} kıyafet mankene birer kez giydirilecek; ${todo.length} kombin bunlarla hazır olur.\nToplam ${credits} FASHN kredisi (~${(credits * USD_PER_CREDIT).toFixed(2)} $), yaklaşık ${minutes} dakika.\n\nUygulamayı kullanmaya devam edebilirsin; her kombin hazır oldukça görünür.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Hazırla', onPress: () => missingItems.forEach((it) => renderTryOn(model.id, [it])) },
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
          {busy > 0 ? `Hazırlanıyor… (${busy} kıyafet sırada)` : done ? 'Hepsi hazır' : label}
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
