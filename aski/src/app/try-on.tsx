/**
 * Gardıroptan seçilen parçaları büyük mankende gösteren sayfa.
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrepareAll } from '@/components/prepare-all';
import { RealStage } from '@/components/real-stage';
import { Button, T, tap } from '@/components/ui';
import { CATEGORY_LABELS, categoryOf } from '@/lib/garments';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

export default function TryOn() {
  const p = usePalette();
  const { items, profile, tryOn, toggleTryOn, clearTryOn, markWorn, setTryOnIds } = useStore();
  const worn = items.filter((i) => tryOn.includes(i.id));
  const rows = (['bottom', 'top', 'outer', ...(profile.tryOnShoes ? (['shoes'] as const) : [])] as const)
    .map((c) => ({ c, list: items.filter((i) => categoryOf(i.kind) === c && i.photoUri) }))
    .filter((r) => r.list.length > 0);

  // Hiç parça seçilmeden açıldıysa ilk alt + üst ile başla.
  useEffect(() => {
    if (tryOn.length === 0) {
      const first = rows.filter((r) => r.c === 'bottom' || r.c === 'top').map((r) => r.list[0].id);
      if (first.length) setTryOnIds(first);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ScrollView contentContainerStyle={{ padding: Space.lg, gap: Space.md, paddingBottom: 60 }} contentInsetAdjustmentBehavior="automatic">
      <RealStage items={worn} height={460} />

      {rows.length === 0 ? (
        <T variant="callout">Gardırobunda fotoğraflı kıyafet yok. Önce birkaç parça ekle.</T>
      ) : (
        <>
          <T variant="caption">Dokunarak değiştir. Hazırlanmış kombinler anında, kredisiz görünür.</T>
          {rows.map(({ c, list }) => (
            <View key={c} style={{ gap: 6 }}>
              <Text style={{ color: p.textSecondary, fontSize: 13, fontWeight: '600' }}>{CATEGORY_LABELS[c]}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {list.map((it) => {
                  const on = tryOn.includes(it.id);
                  return (
                    <Pressable
                      key={it.id}
                      accessibilityRole="button"
                      accessibilityLabel={it.name}
                      accessibilityState={{ selected: on }}
                      onPress={() => {
                        tap();
                        toggleTryOn(it.id);
                      }}
                      style={[styles.thumb, { borderColor: on ? p.accent : 'transparent', backgroundColor: p.card }]}>
                      <Image source={{ uri: it.photoUri }} style={styles.thumbImg} contentFit="cover" />
                      {on && (
                        <View style={[styles.check, { backgroundColor: p.accent }]}>
                          <SymbolView name="checkmark" size={11} tintColor={p.onAccent} weight="bold" />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ))}
          <PrepareAll />
          {worn.length > 0 && (
            <Button
              label="Bugün bunu giyeceğim"
              onPress={() => {
                markWorn(worn.map((i) => i.id));
                Alert.alert('Kaydedildi', 'Bu parçaları önümüzdeki birkaç gün tekrar önermeyeceğim.');
              }}
            />
          )}
          <Button
            kind="secondary"
            label="Mankeni soy"
            onPress={() => {
              clearTryOn();
              router.back();
            }}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: 440,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  pieces: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  thumb: { width: 72, height: 72, borderRadius: 14, borderWidth: 3, overflow: 'hidden', borderCurve: 'continuous' },
  thumbImg: { width: '100%', height: '100%' },
  check: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  piece: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 12,
  },
});
