import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Button, Card, Segmented, T, tap } from '@/components/ui';
import { COLORS, colorInfo } from '@/lib/colors';
import { GARMENT_KINDS, categoryOf, kindLabel } from '@/lib/garments';
import type { Category, Formality, GarmentKind, Warmth } from '@/lib/types';

const DEFAULT_KIND: Record<Category, GarmentKind> = {
  top: 'shirt',
  bottom: 'pants',
  outer: 'coat',
  shoes: 'shoes',
  belt: 'belt',
  accessory: 'bag',
};
import { persistPhoto } from '@/lib/photos';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

export default function AddItem() {
  const p = usePalette();
  const { addItem } = useStore();
  const params = useLocalSearchParams<{ category?: Category }>();
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [fix, setFix] = useState(true);
  const [added, setAdded] = useState(0);
  const [saving, setSaving] = useState(false);
  const [kind, setKind] = useState<GarmentKind>(() => (params.category && DEFAULT_KIND[params.category]) || 'sweater');
  const [color, setColor] = useState('krem');
  const [name, setName] = useState('');
  const [warmth, setWarmth] = useState(1);
  const [formality, setFormality] = useState(0);
  const [long, setLong] = useState(true);
  const [sporty, setSporty] = useState(false);

  const pick = async (camera: boolean) => {
    const perm = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin gerekli', camera ? 'Kıyafetini çekmek için kamera izni vermelisin.' : 'Fotoğraf seçmek için galeri izni vermelisin.');
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled) {
      const uri = res.assets[0].uri;
      setPhotoUri(uri);
    }
  };

  const cat = categoryOf(kind);
  const showLong = cat === 'top' || cat === 'bottom' || cat === 'outer';
  const metalOnly = cat === 'accessory' && kind !== 'bag' && kind !== 'hat';
  const palette = metalOnly ? COLORS.filter((c) => c.metal) : COLORS.filter((c) => !c.metal || kind === 'bag');

  /** Kaydeder; fotoğraf düzeltme arka planda sürer, beklemeye gerek yok. */
  const save = async (another: boolean) => {
    if (saving) return;
    if (!photoUri) {
      Alert.alert('Fotoğraf gerekli', 'Önce kıyafetinin fotoğrafını çek ya da galeriden seç.');
      return;
    }
    setSaving(true);
    let stored: string;
    try {
      stored = await persistPhoto(photoUri);
    } catch {
      stored = photoUri;
    }
    const finalName = name.trim() || `${colorInfo(color).name} ${kindLabel(kind).toLocaleLowerCase('tr')}`;
    addItem({
      id: `u-${Date.now()}`,
      name: finalName,
      kind,
      color,
      warmth: (warmth + 1) as Warmth,
      formality: (formality + 1) as Formality,
      long: showLong ? long : false,
      sporty: sporty || undefined,
      photoUri: stored,
      cleaning: fix || undefined,
      createdAt: new Date().toISOString(),
    });
    setSaving(false);
    if (!another) {
      router.back();
      return;
    }
    tap();
    setAdded((n) => n + 1);
    setPhotoUri(undefined);
    setName('');
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.background }}
      contentContainerStyle={{ padding: Space.xl, gap: Space.lg, paddingBottom: 60 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <View style={[styles.photo, { backgroundColor: p.stage }]}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
        ) : (
          <View style={{ alignItems: 'center', gap: Space.sm }}>
            <SymbolView name="camera" size={44} tintColor={p.textSecondary} />
            <Text style={{ color: p.textSecondary, fontSize: 15, fontWeight: '600' }}>Kıyafetinin fotoğrafını çek</Text>
          </View>
        )}
      </View>
      {added > 0 && (
        <T variant="caption" style={{ color: p.accentText }}>
          {added} parça eklendi. Fotoğrafları arka planda düzeltiliyor, sen eklemeye devam et.
        </T>
      )}
      <View style={styles.switchRow}>
        <T variant="body" style={{ flex: 1 }}>
          Fotoğrafı düzelt: beyaz zemin, ütülü, askıda (arka planda, 2 kredi)
        </T>
        <Switch value={fix} onValueChange={setFix} trackColor={{ true: p.accent }} />
      </View>
      <View style={{ flexDirection: 'row', gap: Space.sm }}>
        <Button
          kind="primary"
          label="Fotoğraf çek"
          style={{ flex: 1 }}
          icon={<SymbolView name="camera" size={18} tintColor={p.onInverse} />}
          onPress={() => pick(true)}
        />
        <Button
          kind="secondary"
          label="Galeriden"
          style={{ flex: 1 }}
          icon={<SymbolView name="photo" size={18} tintColor={p.text} />}
          onPress={() => pick(false)}
        />
      </View>
      <T variant="caption">
        Yatakta, koltukta ya da buruşuk çekmen sorun değil; kaydedince fotoğrafı arka planda düzeltirim. Türü ve rengi
        aşağıdan seç.
      </T>

      <Card>
        <T variant="label">Tür</T>
        <View style={styles.kinds}>
          {GARMENT_KINDS.map((g) => {
            const on = g.kind === kind;
            return (
              <Pressable
                key={g.kind}
                accessibilityRole="button"
                accessibilityLabel={g.label}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  setKind(g.kind);
                  const c = categoryOf(g.kind);
                  if (c === 'accessory' && g.kind !== 'bag' && g.kind !== 'hat' && !colorInfo(color).metal) setColor('altin');
                  else if (colorInfo(color).metal && (c !== 'accessory' || g.kind === 'hat')) setColor('siyah');
                }}
                style={[styles.kind, { backgroundColor: p.cardMuted, borderColor: on ? p.inverse : p.cardMuted }]}>
                <GarmentIcon kind={g.kind} colorId={color} size={34} />
                <Text style={{ fontSize: 11, fontWeight: '600', color: p.text }}>{g.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <T variant="label">Renk · {colorInfo(color).name}</T>
        <View style={styles.colors}>
          {palette.map((c) => {
            const on = c.id === color;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityLabel={c.name}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  setColor(c.id);
                }}
                style={[styles.colorRing, { borderColor: on ? p.inverse : 'transparent' }]}>
                <View style={[styles.color, { backgroundColor: c.hex, borderColor: p.border }]} />
              </Pressable>
            );
          })}
        </View>

        <T variant="label">Ad (isteğe bağlı)</T>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={`${colorInfo(color).name} ${kindLabel(kind).toLocaleLowerCase('tr')}`}
          placeholderTextColor={p.textSecondary}
          style={[styles.input, { color: p.text, borderColor: p.border, backgroundColor: p.card }]}
          accessibilityLabel="Parçanın adı"
        />
      </Card>

      <Card>
        <T variant="label">Kalınlık</T>
        <Segmented values={['İnce', 'Orta', 'Kalın']} index={warmth} onChange={setWarmth} />
        <T variant="label">Ortam</T>
        <Segmented values={['Günlük', 'Smart', 'Şık']} index={formality} onChange={setFormality} />
        {showLong && (
          <View style={styles.switchRow}>
            <T variant="body" style={{ flex: 1 }}>
              {cat === 'bottom' ? 'Uzun boy' : 'Uzun kol'}
            </T>
            <Switch value={long} onValueChange={setLong} trackColor={{ true: p.accent }} />
          </View>
        )}
        {cat !== 'accessory' && cat !== 'belt' && (
          <View style={styles.switchRow}>
            <T variant="body" style={{ flex: 1 }}>
              Spor giyim (eşofman, tayt, koşu ayakkabısı)
            </T>
            <Switch value={sporty} onValueChange={setSporty} trackColor={{ true: p.accent }} />
          </View>
        )}
      </Card>

      <Button kind="accent" label={saving ? 'Kaydediliyor…' : 'Gardıroba ekle'} onPress={() => save(false)} />
      <Button kind="secondary" label="Kaydet ve yenisini ekle" onPress={() => save(true)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  photo: {
    height: 240,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  kind: {
    width: '18%',
    aspectRatio: 0.9,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  colorRing: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  color: { width: 34, height: 34, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth },
  input: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
  switchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
});
