/**
 * Tam ekran fotoğraf görüntüleyici.
 * - İki parmakla yakınlaştır, çift dokunuşla büyüt/küçült.
 * - Kapatmak için: tek dokunuş (yakınlaştırılmamışken), aşağı kaydırma ya da "Kapat" düğmesi.
 */
import { Image, type ImageSource } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useRef } from 'react';
import {
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tap } from '@/components/ui';

export function ZoomViewer({ source, visible, onClose }: { source: ImageSource | number; visible: boolean; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, 54);
  const bottom = Math.max(insets.bottom, 24);
  const scroll = useRef<ScrollViewInstance>(null);
  const scale = useRef(1);
  const lastTap = useRef(0);
  const single = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = () => {
    if (single.current) clearTimeout(single.current);
    scale.current = 1;
    onClose();
  };

  const onTap = (x: number, y: number) => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      // Çift dokunuş: dokunulan yere 2,5 kat yakınlaş ya da tekrar sığdır.
      if (single.current) clearTimeout(single.current);
      lastTap.current = 0;
      tap();
      const zoomIn = scale.current < 1.2;
      const w = zoomIn ? width / 2.5 : width;
      const h = zoomIn ? height / 2.5 : height;
      scroll.current?.scrollResponderZoomTo({
        x: zoomIn ? Math.max(0, x - w / 2) : 0,
        y: zoomIn ? Math.max(0, y - h / 2) : 0,
        width: w,
        height: h,
        animated: true,
      });
      return;
    }
    lastTap.current = now;
    // Tek dokunuş: yakınlaştırılmamışsa kapat.
    single.current = setTimeout(() => {
      if (scale.current < 1.05) close();
    }, 300);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scale.current = e.nativeEvent.zoomScale ?? 1;
  };
  const onEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Yakınlaştırılmamışken aşağı doğru çekince kapat.
    if ((e.nativeEvent.zoomScale ?? 1) < 1.05 && e.nativeEvent.contentOffset.y < -70) close();
  };

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="overFullScreen" transparent statusBarTranslucent onRequestClose={close}>
      <View style={styles.backdrop}>
        <ScrollView
          ref={scroll}
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{ width, height }}
          maximumZoomScale={5}
          minimumZoomScale={1}
          bouncesZoom
          alwaysBounceVertical
          centerContent
          scrollEventThrottle={16}
          onScroll={onScroll}
          onScrollEndDrag={onEndDrag}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}>
          <Pressable onPress={(e) => onTap(e.nativeEvent.locationX, e.nativeEvent.locationY)} style={{ width, height }}>
            <Image source={source} style={{ width, height }} contentFit="contain" accessibilityLabel="Büyütülmüş fotoğraf" />
          </Pressable>
        </ScrollView>

        <Pressable accessibilityRole="button" accessibilityLabel="Kapat" hitSlop={16} onPress={close} style={[styles.close, { top }]}>
          <SymbolView name="xmark" size={20} tintColor="#fff" weight="bold" />
        </Pressable>

        <Pressable accessibilityRole="button" onPress={close} style={[styles.bottomClose, { bottom }]}>
          <Text style={{ color: '#1C1B1A', fontSize: 16, fontWeight: '700' }}>Kapat</Text>
        </Pressable>
        <View pointerEvents="none" style={[styles.hint, { bottom: bottom + 62 }]}>
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>İki parmakla yakınlaştır · Çift dokun</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000' },
  close: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomClose: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 36,
    paddingVertical: 12,
  },
  hint: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
});
