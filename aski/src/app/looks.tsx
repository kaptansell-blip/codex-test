/**
 * Kombinlerim: favoriye eklenen ve "bugün bunu giyeceğim" denen, mankende giydirilmiş
 * kombinlerin galerisi. Bir kombine dokununca büyük hali, parçaları ve paylaşma açılır.
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Button, Segmented, T, tap } from '@/components/ui';
import { ZoomViewer } from '@/components/zoom-viewer';
import type { SavedLook } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });

export default function Looks() {
  const p = usePalette();
  const { looks, items, setFavorite, removeLook, setTryOnIds } = useStore();
  const [tab, setTab] = useState(() => (looks.some((l) => l.favorite) || !looks.some((l) => l.worn) ? 0 : 1));
  const [openId, setOpenId] = useState<string | undefined>();
  const [zoom, setZoom] = useState(false);

  const list = looks
    .filter((l) => (tab === 0 ? l.favorite : l.worn))
    .sort((a, b) => b.date.localeCompare(a.date));
  const open = looks.find((l) => l.id === openId);
  const piecesOf = (l: SavedLook) => items.filter((i) => l.itemIds.includes(i.id));

  const share = async (l: SavedLook) => {
    const names = piecesOf(l).map((i) => i.name).join(', ');
    try {
      await Share.share({ url: l.imageUri, message: names ? `Bugünkü kombinim: ${names}` : undefined });
    } catch {
      Alert.alert('Paylaşılamadı', 'Fotoğraf paylaşılamadı, tekrar dene.');
    }
  };

  const tryAgain = (l: SavedLook) => {
    const ids = l.itemIds.filter((id) => items.some((i) => i.id === id));
    if (!ids.length) {
      Alert.alert('Parçalar yok', 'Bu kombinin parçaları gardırobundan silinmiş.');
      return;
    }
    setTryOnIds(ids);
    router.push('/try-on');
  };

  const askRemove = (l: SavedLook) =>
    Alert.alert('Kombini sil', 'Bu kombin favorilerden ve geçmişten silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          setOpenId(undefined);
          removeLook(l.id);
        },
      },
    ]);

  if (open) {
    const pieces = piecesOf(open);
    return (
      <ScrollView contentContainerStyle={{ padding: Space.lg, gap: Space.md, paddingBottom: 60 }} contentInsetAdjustmentBehavior="automatic">
        <ZoomViewer source={{ uri: open.imageUri }} visible={zoom} onClose={() => setZoom(false)} />
        <Pressable accessibilityRole="button" accessibilityLabel="Geri" onPress={() => setOpenId(undefined)} style={styles.back} hitSlop={10}>
          <SymbolView name="chevron.left" size={16} tintColor={p.accent} weight="semibold" />
          <Text style={{ color: p.accent, fontSize: 16, fontWeight: '600' }}>Kombinlerim</Text>
        </Pressable>
        <Pressable accessibilityRole="imagebutton" accessibilityHint="Büyütmek için dokun" onPress={() => setZoom(true)}>
          <Image source={{ uri: open.imageUri }} style={[styles.big, { backgroundColor: '#E9E6E1' }]} contentFit="contain" transition={200} />
        </Pressable>
        <T variant="caption">
          {dateLabel(open.date)}
          {open.worn ? ' · Giyildi' : ''}
          {open.favorite ? ' · Favori' : ''}
        </T>
        <View style={{ gap: Space.sm }}>
          {pieces.map((it) => (
            <View key={it.id} style={[styles.piece, { backgroundColor: p.card }]}>
              <GarmentIcon item={it} size={40} />
              <Text style={{ color: p.text, fontSize: 15, fontWeight: '600', flex: 1 }}>{it.name}</Text>
            </View>
          ))}
          {pieces.length < open.itemIds.length && (
            <T variant="caption">Bazı parçalar gardırobundan silinmiş.</T>
          )}
        </View>
        <Button
          kind="accent"
          label="Paylaş"
          icon={<SymbolView name="square.and.arrow.up" size={18} tintColor={p.onAccent} />}
          onPress={() => share(open)}
        />
        <Button kind="primary" label="Tekrar mankende dene" onPress={() => tryAgain(open)} />
        <Button
          kind="secondary"
          label={open.favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
          onPress={() => {
            tap();
            if (open.favorite && !open.worn) setOpenId(undefined); // kayıt tamamen kalkacak
            setFavorite(open.id, !open.favorite);
          }}
        />
        <Button kind="secondary" label="Sil" onPress={() => askRemove(open)} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: Space.lg, gap: Space.md, paddingBottom: 60 }} contentInsetAdjustmentBehavior="automatic">
      <Segmented
        values={[`Favoriler ${looks.filter((l) => l.favorite).length}`, `Geçmiş ${looks.filter((l) => l.worn).length}`]}
        index={tab}
        onChange={setTab}
      />
      {list.length === 0 ? (
        <View style={{ alignItems: 'center', gap: Space.sm, paddingVertical: 40 }}>
          <SymbolView name={tab === 0 ? 'heart' : 'calendar'} size={40} tintColor={p.textSecondary} />
          <T variant="callout" style={{ textAlign: 'center' }}>
            {tab === 0
              ? 'Mankene giydirdiğin bir kombini beğenirsen, fotoğrafın sol üstündeki kalbe dokun; burada saklanır.'
              : 'Giydirilmiş bir kombin için "Bugün bunu giyeceğim" dediğinde burada tarihiyle saklanır.'}
          </T>
        </View>
      ) : (
        <View style={styles.grid}>
          {list.map((l) => (
            <Pressable
              key={l.id}
              accessibilityRole="button"
              accessibilityLabel={piecesOf(l).map((i) => i.name).join(', ') || 'Kombin'}
              onPress={() => {
                tap();
                setOpenId(l.id);
              }}
              style={({ pressed }) => [styles.cell, { backgroundColor: p.card, opacity: pressed ? 0.8 : 1 }]}>
              <Image source={{ uri: l.imageUri }} style={styles.thumb} contentFit="cover" contentPosition="top" transition={200} />
              {l.favorite && (
                <View style={styles.fav}>
                  <SymbolView name="heart.fill" size={13} tintColor="#D64545" />
                </View>
              )}
              <View style={{ padding: 8, gap: 2 }}>
                <Text numberOfLines={1} style={{ color: p.text, fontSize: 13, fontWeight: '600' }}>
                  {piecesOf(l).map((i) => i.name).join(', ') || 'Kombin'}
                </Text>
                <Text style={{ color: p.textSecondary, fontSize: 12 }}>{dateLabel(l.date)}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  cell: { width: '48.5%', borderRadius: Radius.md, overflow: 'hidden', borderCurve: 'continuous' },
  thumb: { width: '100%', aspectRatio: 0.75, backgroundColor: '#E9E6E1' },
  fav: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  big: { width: '100%', aspectRatio: 0.75, borderRadius: Radius.lg },
  piece: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, padding: Space.sm, borderRadius: Radius.md },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
});
