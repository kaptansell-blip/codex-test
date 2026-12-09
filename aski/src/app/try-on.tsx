/**
 * Gardıroptan seçilen parçaları büyük mankende gösteren sayfa.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Mannequin } from '@/components/mannequin';
import { RealStage } from '@/components/real-stage';
import { Button, Segmented, T, tap } from '@/components/ui';
import { lookFromItems } from '@/lib/stylist';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

export default function TryOn() {
  const p = usePalette();
  const { items, tryOn, toggleTryOn, clearTryOn, profile, markWorn } = useStore();
  const worn = items.filter((i) => tryOn.includes(i.id));
  const [real, setReal] = useState(0);

  return (
    <ScrollView contentContainerStyle={{ padding: Space.lg, gap: Space.md }} contentInsetAdjustmentBehavior="automatic">
      <Segmented values={['Çizim manken', 'Gerçek manken']} index={real} onChange={setReal} />
      {real === 1 ? (
        <RealStage items={worn} height={480} />
      ) : (
        <View style={[styles.stage, { backgroundColor: p.stage }]}>
          <Mannequin
            heightCm={profile.heightCm}
            weightKg={profile.weightKg}
            gender={profile.gender}
            tone={profile.tone}
            look={lookFromItems(worn)}
            height={420}
          />
        </View>
      )}

      {worn.length === 0 ? (
        <T variant="callout">Gardıroptan parça seçmedin. Dolaptaki kıyafetlere dokunarak seçebilirsin.</T>
      ) : (
        <>
          <T variant="caption">Bir parçaya dokunursan mankenden çıkar.</T>
          <View style={styles.pieces}>
            {worn.map((it) => (
              <Pressable
                key={it.id}
                accessibilityRole="button"
                accessibilityLabel={`${it.name}, çıkar`}
                onPress={() => {
                  tap();
                  toggleTryOn(it.id);
                }}
                style={[styles.piece, { backgroundColor: p.cardMuted }]}
              >
                <GarmentIcon item={it} size={28} />
                <Text style={{ color: p.text, fontSize: 13, fontWeight: '600' }}>{it.name}</Text>
              </Pressable>
            ))}
          </View>
          <Button
            label="Bugün bunu giyeceğim"
            onPress={() => {
              markWorn(worn.map((i) => i.id));
              Alert.alert('Kaydedildi', 'Bu parçaları önümüzdeki birkaç gün tekrar önermeyeceğim.');
            }}
          />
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
