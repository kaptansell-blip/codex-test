/**
 * Gardırop: ahşap görünümlü, bölmeli bir dolap.
 * Her bölme yatay kayar, böylece yüzlerce parça olsa da düzenli kalır.
 * Üstteki arama tüm bölmeleri süzer; "Liste" görünümü klasik ızgarayı gösterir.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, Stack } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Card, Chip, Screen, Segmented, T, tap } from '@/components/ui';
import { colorInfo, hexOf, lightness } from '@/lib/colors';
import { CLEAN_CREDITS } from '@/lib/photos';
import { CATEGORY_LABELS, CATEGORY_ORDER, categoryOf, kindLabel } from '@/lib/garments';
import type { Category, ClosetMaterial, Item } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

type Material = { id: ClosetMaterial; label: string; wood: [string, string, string]; inner: [string, string]; ink: string };

const MATERIALS: Material[] = [
  { id: 'ceviz', label: 'Ceviz', wood: ['#8A6A50', '#6E4F38', '#5A3F2C'], inner: ['#F1E8DD', '#E2D4C3'], ink: '#4A3A2C' },
  { id: 'mese', label: 'Açık meşe', wood: ['#D8C09C', '#C4A67D', '#B0916A'], inner: ['#F8F2E8', '#ECE1CF'], ink: '#5C4A33' },
  { id: 'siyah', label: 'Mat siyah', wood: ['#3B3A38', '#2C2B29', '#201F1E'], inner: ['#EEEBE6', '#DCD7CF'], ink: '#3A3836' },
  { id: 'beyaz', label: 'Beyaz lake', wood: ['#F1EDE6', '#E1DBD1', '#D2CABD'], inner: ['#FCFBF8', '#F0ECE5'], ink: '#5E574D' },
];

type Section = {
  id: string;
  label: string;
  icon: 'hanger' | 'square.stack.3d.up' | 'shoe' | 'bag' | 'sparkles';
  style: 'hang' | 'shelf' | 'drawer';
  addCategory: Category;
  match: (it: Item) => boolean;
};

const SECTIONS: Section[] = [
  { id: 'outer', label: 'Dış giyim', icon: 'hanger', style: 'hang', addCategory: 'outer', match: (i) => categoryOf(i.kind) === 'outer' },
  { id: 'top', label: 'Üstler', icon: 'hanger', style: 'hang', addCategory: 'top', match: (i) => categoryOf(i.kind) === 'top' },
  { id: 'bottom', label: 'Altlar', icon: 'square.stack.3d.up', style: 'shelf', addCategory: 'bottom', match: (i) => categoryOf(i.kind) === 'bottom' },
  { id: 'shoes', label: 'Ayakkabılık', icon: 'shoe', style: 'shelf', addCategory: 'shoes', match: (i) => categoryOf(i.kind) === 'shoes' },
  { id: 'bags', label: 'Çanta ve şapka', icon: 'bag', style: 'shelf', addCategory: 'accessory', match: (i) => i.kind === 'bag' || i.kind === 'hat' },
  {
    id: 'drawer',
    label: 'Takı ve kemer çekmecesi',
    icon: 'sparkles',
    style: 'drawer',
    addCategory: 'belt',
    match: (i) => ['earring', 'necklace', 'watch', 'belt'].includes(i.kind),
  },
];

const fold = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');

export default function Wardrobe() {
  const p = usePalette();
  const { items, profile, history, updateProfile, removeItem, updateItem, tryOn, toggleTryOn } = useStore();
  const [view, setView] = useState(0);
  const [sortByColor, setSortByColor] = useState(0);
  const [filter, setFilter] = useState<Category | 'all'>('all');
  const [query, setQuery] = useState('');

  const material = MATERIALS.find((m) => m.id === profile.closetMaterial) ?? MATERIALS[0];

  const visible = useMemo(() => {
    const q = fold(query.trim());
    const list = q
      ? items.filter((i) => fold(`${i.name} ${kindLabel(i.kind)} ${colorInfo(i.color).name}`).includes(q))
      : items;
    return sortByColor ? [...list].sort((a, b) => lightness(hexOf(b.color)) - lightness(hexOf(a.color))) : list;
  }, [items, query, sortByColor]);

  const cleaningCount = items.filter((i) => i.cleaning).length;
  const unworn = useMemo(() => {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const wornIds = new Set(history.filter((h) => new Date(h.date) >= since).flatMap((h) => h.itemIds));
    return items.filter((i) => !wornIds.has(i.id)).length;
  }, [items, history]);

  const toggle = (it: Item) => {
    tap();
    toggleTryOn(it.id);
  };
  const askDelete = (it: Item) =>
    Alert.alert(it.name, it.cleaning ? 'Fotoğrafı arka planda düzeltiliyor…' : it.cleanError, [
      { text: 'Düzenle', onPress: () => router.push({ pathname: '/edit-item', params: { id: it.id } }) },
      ...(it.photoUri && !it.cleaning
        ? [{ text: `Fotoğrafı düzelt (${CLEAN_CREDITS} kredi)`, onPress: () => updateItem(it.id, { cleaning: true, cleanError: undefined }) }]
        : []),
      {
        text: 'Sil',
        style: 'destructive' as const,
        onPress: () =>
          Alert.alert(it.name, 'Bu parçayı gardırobundan silmek istiyor musun?', [
            { text: 'Vazgeç', style: 'cancel' },
            { text: 'Sil', style: 'destructive', onPress: () => removeItem(it.id) },
          ]),
      },
      { text: 'Vazgeç', style: 'cancel' as const },
    ]);
  const addTo = (category?: Category) =>
    router.push(category ? { pathname: '/add-item', params: { category } } : '/add-item');

  const counts = CATEGORY_ORDER.map((c) => ({ c, n: visible.filter((i) => categoryOf(i.kind) === c).length }));
  const grid = filter === 'all' ? visible : visible.filter((i) => categoryOf(i.kind) === filter);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              {tryOn.length > 0 && (
                <Link href="/try-on" asChild>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Mankende gör, ${tryOn.length} parça`} hitSlop={10}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                      <SymbolView name="figure.stand" size={22} tintColor={p.accent} />
                      <Text style={{ color: p.accent, fontWeight: '700', fontSize: 15 }}>{tryOn.length}</Text>
                    </View>
                  </Pressable>
                </Link>
              )}
              <Link href="/looks" asChild>
                <Pressable accessibilityRole="button" accessibilityLabel="Kombinlerim: favoriler ve geçmiş" hitSlop={10}>
                  <SymbolView name="heart" size={21} tintColor={p.accent} />
                </Pressable>
              </Link>
              <Link href="/add-item" asChild>
                <Pressable accessibilityRole="button" accessibilityLabel="Parça ekle" hitSlop={10}>
                  <SymbolView name="plus" size={22} tintColor={p.accent} weight="semibold" />
                </Pressable>
              </Link>
            </View>
          ),
        }}
      />
      <Screen>
        {/* Büyük, kaçırılmayacak ekleme düğmesi */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kıyafet ekle"
          onPress={() => {
            tap();
            addTo();
          }}
          style={({ pressed }) => [styles.addHero, { backgroundColor: p.accent, opacity: pressed ? 0.85 : 1 }]}>
          <View style={styles.addIcon}>
            <SymbolView name="camera.fill" size={22} tintColor={p.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: p.onAccent, fontSize: 17, fontWeight: '700' }}>Kıyafet ekle</Text>
            <Text style={{ color: p.onAccent, opacity: 0.85, fontSize: 13 }}>Fotoğrafını çek ya da galeriden seç</Text>
          </View>
          <SymbolView name="chevron.right" size={16} tintColor={p.onAccent} weight="semibold" />
        </Pressable>

        {items.some((i) => i.photoUri) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mankende dene, tüm kombinasyonlar"
            onPress={() => {
              tap();
              router.push('/try-on');
            }}
            style={({ pressed }) => [styles.tryAll, { backgroundColor: p.card, borderColor: p.separator, opacity: pressed ? 0.8 : 1 }]}>
            <SymbolView name="figure.stand" size={22} tintColor={p.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: p.text, fontSize: 16, fontWeight: '700' }}>Mankende dene</Text>
              <Text style={{ color: p.textSecondary, fontSize: 13 }}>Tüm kombinasyonları hazırla, dokunarak değiştir</Text>
            </View>
            <SymbolView name="chevron.right" size={15} tintColor={p.textSecondary} weight="semibold" />
          </Pressable>
        )}

        <View style={[styles.search, { backgroundColor: p.card, borderColor: p.separator }]}>
          <SymbolView name="magnifyingglass" size={17} tintColor={p.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`${items.length} parça içinde ara (ör. siyah, gömlek)`}
            placeholderTextColor={p.textSecondary}
            style={{ flex: 1, color: p.text, fontSize: 16 }}
            clearButtonMode="while-editing"
            returnKeyType="search"
            accessibilityLabel="Gardıropta ara"
          />
        </View>

        <Segmented values={['Dolap', 'Liste']} index={view} onChange={setView} />

        {tryOn.length > 0 && (
          // Link asChild, işlev biçimindeki stili aktarmadığı için çubuk görünmüyordu; doğrudan Pressable.
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap();
              router.push('/try-on');
            }}
            style={({ pressed }) => [styles.tryBar, { backgroundColor: p.inverse, opacity: pressed ? 0.85 : 1 }]}>
            <SymbolView name="figure.stand" size={20} tintColor={p.onInverse} />
            <Text style={{ color: p.onInverse, fontWeight: '700', fontSize: 15, flex: 1 }}>
              Mankende gör ({tryOn.length} parça)
            </Text>
            <SymbolView name="chevron.right" size={14} tintColor={p.onInverse} weight="semibold" />
          </Pressable>
        )}

        {view === 0 ? (
          <LinearGradient colors={material.wood} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.closet}>
            {/* Tepe pervazı */}
            <View style={[styles.crown, { backgroundColor: 'rgba(0,0,0,0.12)' }]} />
            {SECTIONS.map((sec) => {
              const list = visible.filter(sec.match);
              if (query && !list.length) return null;
              return (
                <LinearGradient key={sec.id} colors={material.inner} style={styles.bay}>
                  <View style={styles.bayHead}>
                    <SymbolView name={sec.icon} size={14} tintColor={material.ink} />
                    <Text style={[styles.bayTitle, { color: material.ink }]}>{sec.label}</Text>
                    <Text style={{ color: material.ink, opacity: 0.6, fontSize: 12, fontWeight: '600' }}>{list.length}</Text>
                  </View>
                  {sec.style === 'hang' && <View style={styles.rod} />}
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: sec.style === 'hang' ? 2 : 8, paddingHorizontal: 2, alignItems: 'flex-end' }}>
                    {list.map((it) => (
                      <Slot
                        key={it.id}
                        item={it}
                        hang={sec.style === 'hang'}
                        size={sec.style === 'drawer' ? 40 : sec.style === 'hang' ? 62 : 54}
                        on={tryOn.includes(it.id)}
                        onPress={() => toggle(it)}
                        onLongPress={() => askDelete(it)}
                      />
                    ))}
                    {!query && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${sec.label} bölmesine ekle`}
                        onPress={() => {
                          tap();
                          addTo(sec.addCategory);
                        }}
                        style={[styles.addTile, { borderColor: material.ink, marginTop: sec.style === 'hang' ? 24 : 0 }]}>
                        <SymbolView name="plus" size={18} tintColor={material.ink} />
                        <Text style={{ color: material.ink, fontSize: 11, fontWeight: '600' }}>Ekle</Text>
                      </Pressable>
                    )}
                  </ScrollView>
                  {sec.style !== 'hang' && <View style={[styles.shelfLip, { backgroundColor: material.wood[2] }]} />}
                </LinearGradient>
              );
            })}
            {query && !visible.length && (
              <Text style={{ color: '#fff', textAlign: 'center', padding: Space.lg, fontWeight: '600' }}>
                “{query}” ile eşleşen parça yok.
              </Text>
            )}
          </LinearGradient>
        ) : (
          <View style={{ gap: Space.sm }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
              <Chip label={`Tümü ${visible.length}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
              {counts
                .filter((x) => x.n > 0)
                .map(({ c, n }) => (
                  <Chip key={c} label={`${CATEGORY_LABELS[c]} ${n}`} selected={filter === c} onPress={() => setFilter(c)} />
                ))}
            </ScrollView>
            <View style={styles.grid}>
              {grid.map((it) => {
                const on = tryOn.includes(it.id);
                return (
                  <Pressable
                    key={it.id}
                    accessibilityRole="button"
                    accessibilityLabel={it.name}
                    accessibilityState={{ selected: on }}
                    accessibilityHint="Mankende denemek için dokun, silmek için basılı tut"
                    onPress={() => toggle(it)}
                    onLongPress={() => askDelete(it)}
                    style={({ pressed }) => [
                      styles.cell,
                      { backgroundColor: p.card, borderColor: on ? p.accent : 'transparent', opacity: pressed ? 0.7 : 1 },
                    ]}>
                    <GarmentIcon item={it} size={54} />
                    <Text style={{ color: p.text, fontSize: 12, fontWeight: '600', textAlign: 'center' }} numberOfLines={2}>
                      {it.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {cleaningCount > 0 && (
          <View style={[styles.tryBar, { backgroundColor: p.accentSoft }]}>
            <ActivityIndicator color={p.accent} />
            <Text style={{ color: p.accentText, fontWeight: '600', fontSize: 14, flex: 1 }}>
              {cleaningCount} fotoğraf arka planda düzeltiliyor (beyaz zemin, ütülü, askıda)
            </Text>
          </View>
        )}
        <T variant="caption">Dokun: mankende dene · Basılı tut: fotoğrafı düzelt ya da sil</T>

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
                  <LinearGradient colors={m.wood} style={styles.swatch} />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: p.text }} numberOfLines={1}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <T variant="label">Sırala</T>
          <Segmented values={['Eklenme sırası', 'Renge göre']} index={sortByColor} onChange={setSortByColor} />
        </Card>
      </Screen>
    </>
  );
}

function Slot({
  item,
  hang,
  size,
  on,
  onPress,
  onLongPress,
}: {
  item: Item;
  hang: boolean;
  size: number;
  on: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, mankende dene`}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={{ alignItems: 'center' }}>
      {hang && <SymbolView name="hanger" size={24} tintColor="#8C847A" style={{ marginBottom: -4 }} />}
      <View
        style={[
          styles.slot,
          {
            borderColor: on ? p.accent : 'transparent',
            backgroundColor: on ? 'rgba(255,255,255,0.85)' : 'transparent',
          },
        ]}>
        <GarmentIcon item={item} size={size} />
        {item.cleaning && (
          <View style={styles.busy}>
            <ActivityIndicator color="#fff" size="small" />
          </View>
        )}
        {item.cleanError && !item.cleaning && (
          <View style={[styles.check, { backgroundColor: '#B3261E', left: -4, right: undefined }]}>
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>!</Text>
          </View>
        )}
        {on && (
          <View style={[styles.check, { backgroundColor: p.accent }]}>
            <SymbolView name="checkmark" size={10} tintColor={p.onAccent} weight="bold" />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tryAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  addHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  addIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: 44,
    borderCurve: 'continuous',
  },
  tryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    minHeight: 48,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  closet: {
    borderRadius: Radius.lg,
    padding: 10,
    gap: 8,
    borderCurve: 'continuous',
    boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
  },
  crown: { height: 6, borderRadius: 3, marginHorizontal: 20, marginBottom: 2 },
  bay: {
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 0,
    gap: 4,
    overflow: 'hidden',
    boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.18)',
  },
  bayHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bayTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3, flex: 1, textTransform: 'uppercase' },
  rod: { height: 4, borderRadius: 2, backgroundColor: '#A8A097', marginHorizontal: 2, marginBottom: -14, marginTop: 4 },
  shelfLip: { height: 6, marginHorizontal: -8, marginTop: 4 },
  slot: { borderRadius: 12, borderWidth: 2, padding: 2, marginBottom: 8 },
  busy: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTile: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    marginBottom: 10,
    opacity: 0.7,
  },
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
    borderWidth: 2,
    borderCurve: 'continuous',
  },
});
