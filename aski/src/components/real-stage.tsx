/**
 * Gerçekçi manken sahnesi: yapay zekâ mankenini gösterir, istenirse
 * kombindeki fotoğraflı parçaları FASHN ile üstüne giydirir.
 */
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { tap } from '@/components/ui';
import { ZoomViewer } from '@/components/zoom-viewer';
import { realModelFor } from '@/lib/real-model';
import {
  cachedTryOn,
  cacheKey,
  composeTryOn,
  CREDITS_PER_PIECE,
  piecesToRender,
  SECONDS_PER_PIECE,
  tryOnCandidates,
  USD_PER_CREDIT,
} from '@/lib/real-tryon';
import type { Item } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

export function RealStage({ items, height }: { items: Item[]; height: number }) {
  const p = usePalette();
  const { profile, renders, renderVersion, renderTryOn, looks, saveLook, setFavorite } = useStore();
  const model = realModelFor(profile.gender, profile.heightCm, profile.weightKg);
  const pieces = tryOnCandidates(items, profile.tryOnShoes);
  const key = cacheKey(model.id, pieces);
  const status = renders[key];
  const queuedOrRunning = status === 'queued' || status === 'running';
  const error = typeof status === 'object' ? status.error : undefined;
  const preparing = pieces.some((i) => i.cleaning);

  const [image, setImage] = useState<string | undefined>();
  const [plain, setPlain] = useState(false);
  const [toRender, setToRender] = useState(pieces.length);
  const [zoom, setZoom] = useState(false);
  const [composing, setComposing] = useState(false);
  const [composeError, setComposeError] = useState<string | undefined>();
  const loading = queuedOrRunning || composing;

  // Kombin değişince ya da arka planda bir giydirme bitince kayıttan oku.
  useEffect(() => {
    let alive = true;
    setPlain(false);
    if (!pieces.length) {
      setImage(undefined);
      return;
    }
    setComposeError(undefined);
    (async () => {
      const hit = await cachedTryOn(key);
      if (!alive) return;
      setImage(hit);
      const n = await piecesToRender(model.id, pieces);
      if (!alive) return;
      setToRender(n);
      // Tüm parçalar daha önce giydirildiyse kombini kredisiz birleştir.
      if (!hit && n === 0 && pieces.length > 1) {
        setComposing(true);
        try {
          const out = await composeTryOn(model.id, pieces);
          if (alive) setImage(out);
        } catch (e) {
          if (alive) setComposeError(e instanceof Error ? e.message : 'Kombin birleştirilemedi.');
        } finally {
          if (alive) setComposing(false);
        }
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, renderVersion]);

  const ask = () => {
    tap();
    const credits = toRender * CREDITS_PER_PIECE;
    const reused = pieces.length - toRender;
    Alert.alert(
      'Mankene giydir',
      `${pieces.map((x) => x.name).join(', ')}\n\n` +
        (reused > 0 ? `${reused} parça mankene daha önce giydirilmişti, onlar için kredi gitmez.\n` : '') +
        `Yaklaşık ${toRender * SECONDS_PER_PIECE} saniye, ${credits} FASHN kredisi (~${(credits * USD_PER_CREDIT).toFixed(2)} $).\n\n` +
        'Her kıyafet mankene yalnızca bir kez giydirilir; sonra bütün kombinlerinde kredisiz kullanılır.\n\n' +
        'Beklemen gerekmez: başka ekrana geçebilirsin, hazır olunca burada olacak.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Giydir', onPress: () => renderTryOn(model.id, pieces) },
      ]
    );
  };

  const shown = image && !plain ? image : undefined;
  const ids = pieces.map((i) => i.id);
  const saved = looks.find((l) => l.key === key);
  const isFav = !!saved?.favorite;
  const toggleFav = () => {
    if (!image) return;
    tap();
    if (saved && isFav) setFavorite(saved.id, false);
    else saveLook({ itemIds: ids, modelId: model.id, key, image }, 'favorite').catch(() => Alert.alert('Kaydedilemedi', 'Fotoğraf kaydedilemedi, tekrar dene.'));
  };
  const missing = items.length - pieces.length;

  return (
    <View style={{ gap: Space.sm }}>
      <ZoomViewer source={shown ? { uri: shown } : model.source} visible={zoom} onClose={() => setZoom(false)} />
      <View style={[styles.stage, { height, backgroundColor: '#E9E6E1' }]}>
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityHint="Büyütmek için dokun"
          onPress={() => setZoom(true)}
          style={StyleSheet.absoluteFill}>
          <Image
            source={shown ? { uri: shown } : model.source}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            transition={250}
            accessibilityLabel={shown ? 'Kombini giymiş manken' : 'Manken'}
          />
        </Pressable>
        <View pointerEvents="none" style={[styles.expand, { backgroundColor: p.card }]}>
          <SymbolView name="arrow.up.left.and.arrow.down.right" size={14} tintColor={p.text} />
        </View>
        {loading && (
          <View style={styles.overlay}>
            <ActivityIndicator color="#fff" size="large" />
            <Text style={styles.overlayText}>{composing ? 'Kombin hazırlanıyor…' : status === 'queued' ? 'Sırada bekliyor…' : 'Manken giyiniyor…'}</Text>
            {!composing && (
              <Text style={[styles.overlayText, { fontSize: 13, fontWeight: '500', textAlign: 'center', paddingHorizontal: 24 }]}>
                Yaklaşık {Math.max(1, toRender) * SECONDS_PER_PIECE} saniye. Başka ekrana geçebilirsin.
              </Text>
            )}
          </View>
        )}
        {shown && !loading && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            onPress={toggleFav}
            hitSlop={8}
            style={[styles.heart, { backgroundColor: p.card }]}>
            <SymbolView name={isFav ? 'heart.fill' : 'heart'} size={18} tintColor={isFav ? '#D64545' : p.text} />
          </Pressable>
        )}
        {image && !loading && (
          <Pressable accessibilityRole="button" onPress={() => setPlain((x) => !x)} style={[styles.pill, { backgroundColor: p.card }]}>
            <Text style={{ color: p.text, fontSize: 12, fontWeight: '600' }}>{plain ? 'Giydirilmiş göster' : 'Giydirmeden göster'}</Text>
          </Pressable>
        )}
      </View>

      {(error ?? composeError) && <Text style={{ color: '#B3261E', fontSize: 14 }}>{error ?? composeError}</Text>}

      {preparing && !image && (
        <Text style={{ color: p.textSecondary, fontSize: 14 }}>Kıyafet fotoğrafları hâlâ düzeltiliyor; bitince giydirebilirsin.</Text>
      )}
      {pieces.length > 0 && !image && !loading && !preparing && (
        <Pressable
          accessibilityRole="button"
          onPress={ask}
          style={({ pressed }) => [styles.cta, { backgroundColor: p.accent, opacity: pressed ? 0.7 : 1 }]}>
          <SymbolView name="sparkles" size={18} tintColor={p.onAccent} />
          <Text style={{ color: p.onAccent, fontWeight: '700', fontSize: 16 }}>Bu kombini mankene giydir</Text>
        </Pressable>
      )}
      {pieces.length === 0 && (
        <Text style={{ color: p.textSecondary, fontSize: 14 }}>
          Mankene üst, alt ve dış giyim parçaları giydirilebilir. Gardıroptan kıyafetlerini ekle, sonra burada gör.
        </Text>
      )}
      {pieces.length > 0 && missing > 0 && !image && (
        <Text style={{ color: p.textSecondary, fontSize: 13 }}>
          {profile.tryOnShoes
            ? 'Aksesuar ve fotoğrafı olmayan parçalar şimdilik giydirilmez.'
            : 'Ayakkabı (Profil’den açılabilir), aksesuar ve fotoğrafı olmayan parçalar giydirilmez.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { borderRadius: Radius.lg, overflow: 'hidden', borderCurve: 'continuous' },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  overlayText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  expand: { position: 'absolute', bottom: 12, right: 12, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', top: 12, left: 12, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', top: 12, right: 12, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    minHeight: 50,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
});
