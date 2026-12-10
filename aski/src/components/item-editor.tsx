/**
 * Parça formu: yeni parça ekleme ve var olanı düzenleme aynı ekranı kullanır.
 * Fotoğraf seçilince tür/renk/kalınlık bilgisayardaki sunucuda tahmin edilir ve
 * kullanıcının henüz dokunmadığı alanlara doldurulur.
 */
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Button, Card, Segmented, T, tap } from '@/components/ui';
import { COLORS, colorInfo } from '@/lib/colors';
import { GARMENT_KINDS, categoryOf, kindLabel } from '@/lib/garments';
import { CLEAN_CREDITS, guessGarment, persistPhoto } from '@/lib/photos';
import type { Category, Formality, GarmentKind, Item, Warmth } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

const DEFAULT_KIND: Record<Category, GarmentKind> = {
  top: 'shirt',
  bottom: 'pants',
  outer: 'coat',
  shoes: 'shoes',
  belt: 'belt',
  accessory: 'bag',
};

type Field = 'kind' | 'color' | 'warmth' | 'formality' | 'long' | 'sporty' | 'name';

export function ItemEditor({ item, category }: { item?: Item; category?: Category }) {
  const p = usePalette();
  const { addItem, updateItem, removeItem } = useStore();
  const editing = !!item;
  const [photoUri, setPhotoUri] = useState<string | undefined>(item?.photoUri);
  const [newPhoto, setNewPhoto] = useState(false);
  const [fix, setFix] = useState(!editing);
  const [added, setAdded] = useState(0);
  const [saving, setSaving] = useState(false);
  const [kind, setKind] = useState<GarmentKind>(() => item?.kind ?? ((category && DEFAULT_KIND[category]) || 'sweater'));
  const [color, setColor] = useState(item?.color ?? 'krem');
  const [name, setName] = useState(item?.name ?? '');
  const [warmth, setWarmth] = useState((item?.warmth ?? 2) - 1);
  const [formality, setFormality] = useState((item?.formality ?? 1) - 1);
  const [long, setLong] = useState(item?.long ?? true);
  const [sporty, setSporty] = useState(!!item?.sporty);
  /** Tanıma durumu: çalışıyor / sonuç notu */
  const [guessing, setGuessing] = useState(false);
  const [guessNote, setGuessNote] = useState<string | undefined>();
  const [autoColor, setAutoColor] = useState(false);
  // Kullanıcının elle değiştirdiği alanlar: tahmin bunların üzerine yazmaz.
  const touched = useRef(new Set<Field>());
  const photoToken = useRef(0);
  const touch = (f: Field) => {
    touched.current.add(f);
    if (f === 'color') setAutoColor(false);
  };

  const identify = async (uri: string) => {
    const token = ++photoToken.current;
    setGuessing(true);
    setGuessNote(undefined);
    try {
      const g = await guessGarment(uri);
      if (token !== photoToken.current) return; // bu arada başka fotoğraf seçildi
      const free = (f: Field) => !touched.current.has(f);
      if (g.kind && free('kind')) setKind(g.kind);
      if (g.color && free('color')) {
        setColor(g.color);
        setAutoColor(!g.ai);
      }
      if (g.warmth && free('warmth')) setWarmth(g.warmth - 1);
      if (g.formality && free('formality')) setFormality(g.formality - 1);
      if (g.long !== undefined && free('long')) setLong(g.long);
      if (g.sporty !== undefined && free('sporty')) setSporty(g.sporty);
      if (g.name && free('name')) setName(g.name);
      setGuessNote(
        g.ai
          ? 'Fotoğraftan tanıdım; yanlış olan varsa aşağıdan düzelt.'
          : g.note
            ? `Rengi tahmin ettim. ${g.note}`
            : 'Rengi tahmin ettim; türü aşağıdan seç.'
      );
    } catch {
      if (token === photoToken.current) setGuessNote('Otomatik tanıma yapılamadı; bilgileri aşağıdan seç.');
    } finally {
      if (token === photoToken.current) setGuessing(false);
    }
  };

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
      setNewPhoto(true);
      setFix(true);
      touched.current.clear(); // yeni fotoğraf = yeni tahmin
      identify(uri);
    }
  };

  const cat = categoryOf(kind);
  const showLong = cat === 'top' || cat === 'bottom' || cat === 'outer';
  const metalOnly = cat === 'accessory' && kind !== 'bag' && kind !== 'hat';
  const palette = metalOnly ? COLORS.filter((c) => c.metal) : COLORS.filter((c) => !c.metal || kind === 'bag');
  // Düzenlerken arka planda düzeltme biterse güncel fotoğrafı göster.
  const shownPhoto = editing && !newPhoto ? item?.photoUri : photoUri;
  const autoName = `${colorInfo(color).name} ${kindLabel(kind).toLocaleLowerCase('tr')}`;

  /** Kaydeder; fotoğraf düzeltme arka planda sürer, beklemeye gerek yok. */
  const save = async (another: boolean) => {
    if (saving) return;
    if (!photoUri) {
      Alert.alert('Fotoğraf gerekli', 'Önce kıyafetinin fotoğrafını çek ya da galeriden seç.');
      return;
    }
    setSaving(true);
    let stored = photoUri;
    if (newPhoto) {
      try {
        stored = await persistPhoto(photoUri);
      } catch {}
    }
    const fields = {
      name: name.trim() || autoName,
      kind,
      color,
      warmth: (warmth + 1) as Warmth,
      formality: (formality + 1) as Formality,
      long: showLong ? long : false,
      sporty: sporty || undefined,
      ...(newPhoto || !editing ? { photoUri: stored } : {}),
      autoColor: (autoColor && fix) || undefined,
    };
    if (item) {
      updateItem(item.id, { ...fields, ...(fix ? { cleaning: true, cleanError: undefined } : {}) });
    } else {
      addItem({ id: `u-${Date.now()}`, ...fields, cleaning: fix || undefined, createdAt: new Date().toISOString() });
    }
    setSaving(false);
    if (!another) {
      router.back();
      return;
    }
    tap();
    photoToken.current++;
    touched.current.clear();
    setAdded((n) => n + 1);
    setPhotoUri(undefined);
    setNewPhoto(false);
    setName('');
    setGuessing(false);
    setGuessNote(undefined);
    setAutoColor(false);
  };

  const askDelete = () =>
    item &&
    Alert.alert(item.name, 'Bu parçayı gardırobundan silmek istiyor musun?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => removeItem(item.id), // edit-item ekranı parça kaybolunca kendisi kapanır
      },
    ]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.background }}
      contentContainerStyle={{ padding: Space.xl, gap: Space.lg, paddingBottom: 60 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <View style={[styles.photo, { backgroundColor: p.stage }]}>
        {shownPhoto ? (
          <Image source={{ uri: shownPhoto }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
        ) : (
          <View style={{ alignItems: 'center', gap: Space.sm }}>
            <SymbolView name="camera" size={44} tintColor={p.textSecondary} />
            <Text style={{ color: p.textSecondary, fontSize: 15, fontWeight: '600' }}>Kıyafetinin fotoğrafını çek</Text>
          </View>
        )}
        {guessing && (
          <View style={styles.badge}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Tanınıyor…</Text>
          </View>
        )}
      </View>
      {added > 0 && (
        <T variant="caption" style={{ color: p.accentText }}>
          {added} parça eklendi. Fotoğrafları arka planda düzeltiliyor, sen eklemeye devam et.
        </T>
      )}
      {guessNote && (
        <T variant="caption" style={{ color: p.accentText }}>
          {guessNote}
        </T>
      )}
      {(!editing || newPhoto || !item?.cleaning) && (
        <View style={styles.switchRow}>
          <T variant="body" style={{ flex: 1 }}>
            {editing && !newPhoto
              ? `Fotoğrafı yeniden düzelt (arka planda, ${CLEAN_CREDITS} kredi)`
              : `Fotoğrafı düzelt: beyaz zemin, ütülü, askıda (arka planda, ${CLEAN_CREDITS} kredi)`}
          </T>
          <Switch value={fix} onValueChange={setFix} trackColor={{ true: p.accent }} />
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: Space.sm }}>
        <Button
          kind={editing ? 'secondary' : 'primary'}
          label={editing ? 'Yeni fotoğraf çek' : 'Fotoğraf çek'}
          style={{ flex: 1 }}
          icon={<SymbolView name="camera" size={18} tintColor={editing ? p.text : p.onInverse} />}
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
      {!editing && (
        <T variant="caption">
          Yatakta, koltukta ya da buruşuk çekmen sorun değil; kaydedince fotoğrafı arka planda düzeltirim. Türü ve rengi
          fotoğraftan tahmin ederim, yanlışsa aşağıdan değiştir.
        </T>
      )}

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
                  touch('kind');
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
                  touch('color');
                  setColor(c.id);
                }}
                style={[styles.colorRing, { borderColor: on ? p.inverse : 'transparent' }]}>
                <View style={[styles.color, { backgroundColor: c.hex, borderColor: p.border }]} />
              </Pressable>
            );
          })}
        </View>

        <T variant="label">Ad {editing ? '' : '(isteğe bağlı)'}</T>
        <TextInput
          value={name}
          onChangeText={(t) => {
            touch('name');
            setName(t);
          }}
          placeholder={autoName}
          placeholderTextColor={p.textSecondary}
          style={[styles.input, { color: p.text, borderColor: p.border, backgroundColor: p.card }]}
          accessibilityLabel="Parçanın adı"
        />
      </Card>

      <Card>
        <T variant="label">Kalınlık</T>
        <Segmented
          values={['İnce', 'Orta', 'Kalın']}
          index={warmth}
          onChange={(i) => {
            touch('warmth');
            setWarmth(i);
          }}
        />
        <T variant="label">Ortam</T>
        <Segmented
          values={['Günlük', 'Smart', 'Şık']}
          index={formality}
          onChange={(i) => {
            touch('formality');
            setFormality(i);
          }}
        />
        {showLong && (
          <View style={styles.switchRow}>
            <T variant="body" style={{ flex: 1 }}>
              {cat === 'bottom' ? 'Uzun boy' : 'Uzun kol'}
            </T>
            <Switch
              value={long}
              onValueChange={(v) => {
                touch('long');
                setLong(v);
              }}
              trackColor={{ true: p.accent }}
            />
          </View>
        )}
        {cat !== 'accessory' && cat !== 'belt' && (
          <View style={styles.switchRow}>
            <T variant="body" style={{ flex: 1 }}>
              Spor giyim (eşofman, tayt, koşu ayakkabısı)
            </T>
            <Switch
              value={sporty}
              onValueChange={(v) => {
                touch('sporty');
                setSporty(v);
              }}
              trackColor={{ true: p.accent }}
            />
          </View>
        )}
      </Card>

      {editing ? (
        <>
          <Button kind="accent" label={saving ? 'Kaydediliyor…' : 'Değişiklikleri kaydet'} onPress={() => save(false)} />
          <Button kind="secondary" label="Parçayı sil" onPress={askDelete} />
        </>
      ) : (
        <>
          <Button kind="accent" label={saving ? 'Kaydediliyor…' : 'Gardıroba ekle'} onPress={() => save(false)} />
          <Button kind="secondary" label="Kaydet ve yenisini ekle" onPress={() => save(true)} />
        </>
      )}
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
  badge: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.6)',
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
