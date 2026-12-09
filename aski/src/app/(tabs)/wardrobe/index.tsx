import { Link, Stack } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Mannequin } from '@/components/mannequin';
import { Card, Chip, Screen, Segmented, T, tap } from '@/components/ui';
import { hexOf, lightness } from '@/lib/colors';
import { CATEGORY_LABELS, CATEGORY_ORDER, categoryOf } from '@/lib/garments';
import { lookFromItems } from '@/lib/stylist';
import type { Category, ClosetMaterial, Item } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

const MATERIALS: { id: ClosetMaterial; label: string; frame: string; inner: string }[] = [
  { id: 'ceviz', label: 'Ceviz', frame: '#7B5B43', inner: '#EADFD2' },
  { id: 'mese', label: 'Açık meşe', frame: '#C9AE88', inner: '#F5EEE3' },
  { id: 'siyah', label: 'Mat siyah', frame: '#2F2E2C', inner: '#E9E6E1' },
  { id: 'beyaz', label: 'Beyaz lake', frame: '#DCD6CC', inner: '#FAF8F5' },
];

export default function Wardrobe() {
  const p = usePalette();
  const { items, profile, history, updateProfile, removeItem } = useStore();
  const [sortByColor, setSortByColor] = useState(0);
  const [filter, setFilter] = useState<Category | 'all'>('all');
  const [trying, setTrying] = useState<string[]>([]);

  const material = MATERIALS.find((m) => m.id === profile.closetMaterial) ?? MATERIALS[0];
  const sort = (list: Item[]) =>
    sortByColor ? [...list].sort((a, b) => lightness(hexOf(b.color)) - lightness(hexOf(a.color))) : list;
  const hanging = sort(items.filter((i) => ['outer', 'top', 'bottom'].includes(categoryOf(i.kind))));
  const shelf = sort(items.filter((i) => categoryOf(i.kind) === 'shoes' || i.kind === 'bag' || i.kind === 'hat'));
  const drawer = items.filter((i) => ['earring', 'necklace', 'watch', 'belt'].includes(i.kind));

  const toggle = (it: Item) => {
    tap();
    setTrying((cur) => {
      if (cur.includes(it.id)) return cur.filter((x) => x !== it.id);
      const cat = categoryOf(it.kind);
      const keep = cat === 'accessory' ? cur : cur.filter((x) => categoryOf(items.find((i) => i.id === x)!.kind) !== cat);
      return [...keep, it.id];
    });
  };
  const tryingItems = items.filter((i) => trying.includes(i.id));
  const look = lookFromItems(tryingItems);

  const unworn = useMemo(() => {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const wornIds = new Set(history.filter((h) => new Date(h.date) >= since).flatMap((h) => h.itemIds));
    return items.filter((i) => !wornIds.has(i.id)).length;
  }, [items, history]);

  const counts = CATEGORY_ORDER.map((c) => ({ c, n: items.filter((i) => categoryOf(i.kind) === c).length }));
  const grid = filter === 'all' ? items : items.filter((i) => categoryOf(i.kind) === filter);

  const slot = (it: Item, size: number) => {
    const on = trying.includes(it.id);
    return (
      <Pressable
        key={it.id}
        accessibilityRole="button"
        accessibilityLabel={`${it.name}, mankende dene`}
        accessibilityState={{ selected: on }}
        onPress={() => toggle(it)}
        style={[styles.slot, { borderColor: on ? p.accent : 'transparent', backgroundColor: on ? 'rgba(255,255,255,0.7)' : 'transparent' }]}>
        <GarmentIcon item={it} size={size} />
      </Pressable>
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/add-item" asChild>
              <Pressable accessibilityRole="button" accessibilityLabel="Parça ekle" hitSlop={10}>
                <SymbolView name="plus" size={22} tintColor={p.accent} weight="semibold" />
              </Pressable>
            </Link>
          ),
        }}
      />
      <Screen>
        <T variant="caption">{items.length} parça</T>

        <View style={[styles.closet, { backgroundColor: material.frame }]}>
          <View style={[styles.closetInner, { backgroundColor: material.inner }]}>
            <View style={styles.rod} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingHorizontal: 4 }}>
              {hanging.map((it) => (
                <View key={it.id} style={{ alignItems: 'center' }}>
                  <SymbolView name="hanger" size={22} tintColor="#8C847A" />
                  {slot(it, 56)}
                </View>
              ))}
            </ScrollView>
            <View style={[styles.shelfBar, { backgroundColor: material.frame }]} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 4 }}>
              {shelf.map((it) => slot(it, 46))}
            </ScrollView>
            <View style={[styles.shelfBar, { backgroundColor: material.frame }]} />
            <View style={styles.drawer}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#4A4540' }}>Çekmece</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 2 }}>
                {drawer.map((it) => slot(it, 34))}
              </ScrollView>
            </View>
          </View>
        </View>

        <Card style={{ flexDirection: 'row', gap: Space.md }}>
          <View style={[styles.miniStage, { backgroundColor: p.stage }]}>
            <Mannequin
              heightCm={profile.heightCm}
              weightKg={profile.weightKg}
              shape={profile.shape}
              tone={profile.tone}
              look={look}
              height={230}
            />
          </View>
          <View style={{ flex: 1, gap: Space.sm }}>
            <T variant="headline">Mankende dene</T>
            <T variant="caption">Dolaptaki bir parçaya dokun, mankene giysin. Tekrar dokun, çıkarsın.</T>
            {tryingItems.map((it) => (
              <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={[styles.dot, { backgroundColor: hexOf(it.color), borderColor: p.border }]} />
                <T variant="callout" numberOfLines={1} style={{ flex: 1 }}>
                  {it.name}
                </T>
              </View>
            ))}
            {tryingItems.length > 0 && (
              <Pressable accessibilityRole="button" onPress={() => setTrying([])} hitSlop={8}>
                <Text style={{ color: p.accent, fontWeight: '600', fontSize: 14 }}>Mankeni soy</Text>
              </Pressable>
            )}
          </View>
        </Card>

        <Card>
          <T variant="headline">Dolabını özelleştir</T>
          <View style={{ flexDirection: 'row', gap: Space.sm }}>
            {MATERIALS.map((m) => {
              const on = m.id === material.id;
              return (
                <Pressable
                  key={m.id}
                  accessibilityRole="button"
                  accessibilityLabel={m.label}
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    tap();
                    updateProfile({ closetMaterial: m.id });
                  }}
                  style={[styles.material, { borderColor: on ? p.inverse : p.separator, backgroundColor: p.card }]}>
                  <View style={[styles.swatch, { backgroundColor: m.frame }]} />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: p.text }} numberOfLines={1}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <T variant="label">Sırala</T>
          <Segmented values={['Türe göre', 'Renge göre']} index={sortByColor} onChange={setSortByColor} />
        </Card>

        {unworn > 0 && (
          <Card style={{ backgroundColor: p.accentSoft, flexDirection: 'row', gap: Space.md }}>
            <SymbolView name="sparkles" size={22} tintColor={p.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="headline" style={{ color: p.accentText }}>
                {unworn} parçayı son 30 günde hiç giymedin
              </T>
              <T variant="caption" style={{ color: p.accentText }}>
                Kombin önerirken bunlara da yer açacağım.
              </T>
            </View>
          </Card>
        )}

        <View style={{ gap: Space.sm }}>
          <T variant="headline">Tüm parçalar</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
            <Chip label={`Tümü ${items.length}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
            {counts
              .filter((x) => x.n > 0)
              .map(({ c, n }) => (
                <Chip key={c} label={`${CATEGORY_LABELS[c]} ${n}`} selected={filter === c} onPress={() => setFilter(c)} />
              ))}
          </ScrollView>
          <View style={styles.grid}>
            {grid.map((it) => (
              <Pressable
                key={it.id}
                accessibilityRole="button"
                accessibilityLabel={it.name}
                accessibilityHint="Mankende denemek için dokun, silmek için basılı tut"
                onPress={() => toggle(it)}
                onLongPress={() =>
                  Alert.alert(it.name, 'Bu parçayı gardırobundan silmek istiyor musun?', [
                    { text: 'Vazgeç', style: 'cancel' },
                    { text: 'Sil', style: 'destructive', onPress: () => removeItem(it.id) },
                  ])
                }
                style={({ pressed }) => [styles.cell, { backgroundColor: p.card, opacity: pressed ? 0.7 : 1 }]}>
                <GarmentIcon item={it} size={54} />
                <Text style={{ color: p.text, fontSize: 12, fontWeight: '600', textAlign: 'center' }} numberOfLines={2}>
                  {it.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  closet: { borderRadius: Radius.lg, padding: 10, borderCurve: 'continuous' },
  closetInner: { borderRadius: 10, padding: 10, gap: 8 },
  rod: { height: 4, borderRadius: 2, backgroundColor: '#9A9289', marginHorizontal: 6, marginBottom: -6 },
  shelfBar: { height: 6, borderRadius: 2 },
  drawer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  slot: { borderRadius: 12, borderWidth: 2, padding: 2 },
  miniStage: {
    width: 130,
    height: 250,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
    overflow: 'hidden',
  },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  material: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 12, borderWidth: 2 },
  swatch: { width: 28, height: 28, borderRadius: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  cell: {
    width: '31.5%',
    alignItems: 'center',
    gap: 4,
    paddingVertical: Space.md,
    paddingHorizontal: 6,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
});
