/**
 * Tam ekran fotoğraf görüntüleyici: iki parmakla yakınlaştırma, çift dokunuşla büyütme/küçültme.
 */
import { Image, type ImageSource } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useRef } from 'react';
import { Modal, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tap } from '@/components/ui';

export function ZoomViewer({ source, visible, onClose }: { source: ImageSource | number; visible: boolean; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const zoomed = useRef(false);
  const lastTap = useRef(0);

  const onTap = (x: number, y: number) => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      tap();
      const z = zoomed.current;
      zoomed.current = !z;
      // Çift dokunuş: dokunulan yere 2,5 kat yakınlaş ya da tekrar sığdır.
      const w = z ? width : width / 2.5;
      const h = z ? height : height / 2.5;
      scroll.current?.scrollResponderZoomTo({
        x: z ? 0 : Math.max(0, x - w / 2),
        y: z ? 0 : Math.max(0, y - h / 2),
        width: w,
        height: h,
        animated: true,
      });
    }
    lastTap.current = now;
  };

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="overFullScreen" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView
          ref={scroll}
          style={StyleSheet.absoluteFill}
          contentContainerStyle={{ width, height }}
          maximumZoomScale={5}
          minimumZoomScale={1}
          bouncesZoom
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}>
          <Pressable onPress={(e) => onTap(e.nativeEvent.locationX, e.nativeEvent.locationY)} style={{ width, height }}>
            <Image source={source} style={{ width, height }} contentFit="contain" accessibilityLabel="Büyütülmüş fotoğraf" />
          </Pressable>
        </ScrollView>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kapat"
          hitSlop={12}
          onPress={() => {
            zoomed.current = false;
            onClose();
          }}
          style={[styles.close, { top: insets.top + 8 }]}>
          <SymbolView name="xmark" size={18} tintColor="#fff" weight="bold" />
        </Pressable>
        <View pointerEvents="none" style={[styles.hint, { bottom: insets.bottom + 16 }]}>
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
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
