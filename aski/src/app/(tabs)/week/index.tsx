import { Stack } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Card, Chip, Screen, T, tap } from '@/components/ui';
import { OCCASION_LABELS, outfitItems, simpleRequest, suggestOutfits, type Outfit } from '@/lib/stylist';
import type { Occasion, WearRecord } from '@/lib/types';
import { PrepareButton } from '@/components/prepare-button';
import { RealStage } from '@/components/real-stage';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

const OCCASIONS: Occasion[] = ['casual', 'office', 'evening', 'party', 'date', 'formal', 'sport', 'summer'];

export default function Week() {
  const p = usePalette();
  const { items, forecast, profile, history, feedback } = useStore();
  const [seed, setSeed] = useState(0);
  const [open, setOpen] = useState<string | null>(forecast[0]?.date ?? null);
  const [occasions, setOccasions] = useState<Record<string, Occasion>>({});

  const plan = useMemo(() => {
    const fb = new Map(feedback.map((f) => [f.key, f.liked]));
    const planned: WearRecord[] = [...history];
    return forecast.map((day, i) => {
      const date = new Date(`${day.date}T09:00:00`);
      const weekend = date.getDay() === 0 || date.getDay() === 6;
      const occasion = occasions[day.date] ?? (weekend ? 'casual' : 'office');
      const list = suggestOutfits(
        items,
        { tempC: day.maxC, description: day.description, rainy: day.rainy, sample: false },
        simpleRequest(occasion),
        profile,
        planned,
        fb,
        date
      );
      const outfit: Outfit | undefined = list.length ? list[(seed + i) % Math.min(3, list.length)] : undefined;
      if (outfit) planned.push({ date: day.date, itemIds: outfitItems(outfit).map((x) => x.id) });
      return { day, date, occasion, outfit };
    });
  }, [forecast, items, profile, history, feedback, occasions, seed]);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Haftayı yeniden planla"
              hitSlop={10}
              onPress={() => {
                tap();
                setSeed((s) => s + 1);
              }}>
              <SymbolView name="arrow.triangle.2.circlepath" size={21} tintColor={p.accent} />
            </Pressable>
          ),
        }}
      />
      <Screen>
        <T variant="caption">Önümüzdeki 7 gün, hava durumuna ve gününe göre planlandı.</T>
        <PrepareButton
          outfits={plan.flatMap(({ outfit }) => (outfit ? [outfitItems(outfit)] : []))}
          label="Haftanın kombinlerini önceden giydir"
        />
        {plan.map(({ day, date, occasion, outfit }, i) => {
          const isOpen = open === day.date;
          const pieces = outfit ? outfitItems(outfit) : [];
          return (
            <Card key={day.date} style={[{ padding: Space.md }, i === 0 && { borderWidth: 2, borderColor: p.accent }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                onPress={() => {
                  tap();
                  setOpen(isOpen ? null : day.date);
                }}
                style={styles.row}>
                <View style={styles.date}>
                  <Text style={{ color: p.textSecondary, fontSize: 12, fontWeight: '600' }}>
                    {i === 0 ? 'Bugün' : date.toLocaleDateString('tr-TR', { weekday: 'short' })}
                  </Text>
                  <Text style={{ color: p.text, fontSize: 22, fontWeight: '700' }}>{date.getDate()}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T variant="headline">{OCCASION_LABELS[occasion]}</T>
                  <T variant="caption" numberOfLines={1}>
                    {Math.round(day.maxC)}° · {day.description}
                  </T>
                </View>
                <View style={{ flexDirection: 'row' }}>
                  {pieces.slice(0, 4).map((it) => (
                    <GarmentIcon key={it.id} item={it} size={30} />
                  ))}
                </View>
              </Pressable>
              {isOpen && (
                <View style={{ gap: Space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.separator, paddingTop: Space.md }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
                    {OCCASIONS.map((o) => (
                      <Chip
                        key={o}
                        accent
                        label={OCCASION_LABELS[o]}
                        selected={o === occasion}
                        onPress={() => setOccasions((m) => ({ ...m, [day.date]: o }))}
                      />
                    ))}
                  </ScrollView>
                  {outfit ? (
                    <>
                      <RealStage items={pieces} height={380} />
                      <T variant="callout">{pieces.map((x) => x.name).join(' · ')}</T>
                      <T variant="caption">{outfit.reasons[0]}</T>
                    </>
                  ) : (
                    <T variant="caption">Bu gün için kombin kurmaya yetecek parça yok.</T>
                  )}
                </View>
              )}
            </Card>
          );
        })}
        <Card muted style={{ flexDirection: 'row', gap: Space.md }}>
          <SymbolView name="clock" size={20} tintColor={p.accent} />
          <T variant="caption" style={{ flex: 1 }}>
            Aynı parçayı 3 gün içinde tekrar önermiyorum. Bir güne dokunup ortamını değiştirebilirsin.
          </T>
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: 48 },
  date: { width: 44, alignItems: 'center', borderRadius: Radius.sm },
});
