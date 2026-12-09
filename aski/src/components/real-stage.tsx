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
import { cachedTryOn, cacheKey, CREDITS_PER_PIECE, realTryOn, tryOnCandidates, USD_PER_CREDIT } from '@/lib/real-tryon';
import type { Item } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

export function RealStage({ items, height }: { items: Item[]; height: number }) {
  const p = usePalette();
  const { profile } = useStore();
  const model = realModelFor(profile.gender, profile.heightCm, profile.weightKg);
  const pieces = tryOnCandidates(items);
  const key = cacheKey(model.id, pieces);

  const [image, setImage] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [zoom, setZoom] = useState(false);

  // Kombin ya da manken değişince eski sonucu bırak, önbellekte varsa hemen göster.
  useEffect(() => {
    let alive = true;
    setImage(undefined);
    setError(undefined);
    if (pieces.length) cachedTryOn(key).then((hit) => alive && hit && setImage(hit));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const run = async () => {
    setLoading(true);
    setError(undefined);
    try {
      setImage(await realTryOn(model, pieces));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Giydirme yapılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const ask = () => {
    tap();
    const credits = pieces.length * CREDITS_PER_PIECE;
    Alert.alert(
      'Gerçek mankende gör',
      `${pieces.map((x) => x.name).join(', ')} giydirilecek.\nYaklaşık ${pieces.length * 20} saniye sürer, ${credits} FASHN kredisi (~${(credits * USD_PER_CREDIT).toFixed(2)} $) harcar.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Giydir', onPress: run },
      ]
    );
  };

  const missing = items.length - pieces.length;

  return (
    <View style={{ gap: Space.sm }}>
      <ZoomViewer source={image ? { uri: image } : model.source} visible={zoom} onClose={() => setZoom(false)} />
      <View style={[styles.stage, { height, backgroundColor: '#E9E6E1' }]}>
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityHint="Büyütmek için dokun"
          onPress={() => setZoom(true)}
          style={StyleSheet.absoluteFill}>
          <Image
            source={image ? { uri: image } : model.source}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            transition={250}
            accessibilityLabel={image ? 'Kombini giymiş manken' : 'Manken'}
          />
        </Pressable>
        <View pointerEvents="none" style={[styles.expand, { backgroundColor: p.card }]}>
          <SymbolView name="arrow.up.left.and.arrow.down.right" size={14} tintColor={p.text} />
        </View>
        {loading && (
          <View style={styles.overlay}>
            <ActivityIndicator color="#fff" size="large" />
            <Text style={styles.overlayText}>Manken giyiniyor…</Text>
            <Text style={[styles.overlayText, { fontSize: 13, fontWeight: '500' }]}>Yaklaşık {pieces.length * 20} saniye</Text>
          </View>
        )}
        {image && !loading && (
          <Pressable accessibilityRole="button" onPress={() => setImage(undefined)} style={[styles.pill, { backgroundColor: p.card }]}>
            <Text style={{ color: p.text, fontSize: 12, fontWeight: '600' }}>Giydirmeden göster</Text>
          </Pressable>
        )}
      </View>

      {error && <Text style={{ color: '#B3261E', fontSize: 14 }}>{error}</Text>}

      {pieces.length > 0 && !image && (
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={ask}
          style={({ pressed }) => [styles.cta, { backgroundColor: p.accent, opacity: pressed || loading ? 0.7 : 1 }]}>
          <SymbolView name="sparkles" size={18} tintColor={p.onAccent} />
          <Text style={{ color: p.onAccent, fontWeight: '700', fontSize: 16 }}>Bu kombini gerçek mankene giydir</Text>
        </Pressable>
      )}
      {pieces.length === 0 && (
        <Text style={{ color: p.textSecondary, fontSize: 14 }}>
          Mankene üst, alt ve dış giyim parçaları giydirilebilir. Gardıroptan kıyafetlerini ekle, sonra burada gör.
        </Text>
      )}
      {pieces.length > 0 && missing > 0 && !image && (
        <Text style={{ color: p.textSecondary, fontSize: 13 }}>
          Ayakkabı, aksesuar ve fotoğrafı olmayan parçalar şimdilik giydirilmez.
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
