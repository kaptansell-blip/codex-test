import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Mannequin } from '@/components/mannequin';
import { Button, Card, Chip, Screen, Segmented, T, tap } from '@/components/ui';
import { realModelFor } from '@/lib/real-model';
import type { Gender, SkinTone } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

const GENDERS: { id: Gender; label: string }[] = [
  { id: 'kadin', label: 'Kadın' },
  { id: 'erkek', label: 'Erkek' },
];

const TONES: { id: SkinTone; label: string; a: string; b: string }[] = [
  { id: 'sicak', label: 'Sıcak', a: '#E2B58A', b: '#C9A24A' },
  { id: 'notr', label: 'Nötr', a: '#D8B9A0', b: '#B9AFA3' },
  { id: 'soguk', label: 'Soğuk', a: '#E7C3BE', b: '#B8BEC8' },
];

const STYLES = ['Klasik', 'Minimal', 'Sportif', 'Bohem', 'Sokak', 'Romantik'];

export default function Profile() {
  const p = usePalette();
  const { profile, updateProfile, resetAll } = useStore();
  // Kaydırırken mankeni anında güncelle, bırakınca kaydet
  const [h, setH] = useState(profile.heightCm);
  const [w, setW] = useState(profile.weightKg);
  const [photo, setPhoto] = useState(true);

  return (
    <Screen>
      <T variant="caption">Boyunu, kilonu ve manken tipini (kadın/erkek) seç; manken sana benzesin, kombinleri onun üstünde gör.</T>

      <Card style={{ flexDirection: 'row', gap: Space.md }}>
        <View style={[styles.stage, { backgroundColor: p.stage }]}>
          {photo ? (
            <Image
              source={realModelFor(profile.gender, h, w).source}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={200}
              accessibilityLabel="Gerçekçi manken"
            />
          ) : (
            <Mannequin heightCm={h} weightKg={w} gender={profile.gender} tone={profile.tone} height={280} />
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap();
              setPhoto((x) => !x);
            }}
            style={[styles.stageToggle, { backgroundColor: p.card }]}>
            <Text style={{ color: p.text, fontSize: 11, fontWeight: '600' }}>{photo ? 'Çizim' : 'Gerçek'}</Text>
          </Pressable>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', gap: Space.lg }}>
          <View>
            <View style={styles.sliderHead}>
              <T variant="label">Boy</T>
              <Text style={[styles.value, { color: p.text }]}>{h} cm</Text>
            </View>
            <Slider
              accessibilityLabel="Boy"
              minimumValue={145}
              maximumValue={200}
              step={1}
              value={h}
              onValueChange={(v) => setH(Math.round(v))}
              onSlidingComplete={(v) => updateProfile({ heightCm: Math.round(v) })}
              minimumTrackTintColor={p.accent}
            />
          </View>
          <View>
            <View style={styles.sliderHead}>
              <T variant="label">Kilo</T>
              <Text style={[styles.value, { color: p.text }]}>{w} kg</Text>
            </View>
            <Slider
              accessibilityLabel="Kilo"
              minimumValue={40}
              maximumValue={130}
              step={1}
              value={w}
              onValueChange={(v) => setW(Math.round(v))}
              onSlidingComplete={(v) => updateProfile({ weightKg: Math.round(v) })}
              minimumTrackTintColor={p.accent}
            />
          </View>
        </View>
      </Card>

      <Card>
        <T variant="label">Manken</T>
        <Segmented
          values={GENDERS.map((g) => g.label)}
          index={Math.max(0, GENDERS.findIndex((g) => g.id === profile.gender))}
          onChange={(i) => updateProfile({ gender: GENDERS[i].id })}
        />

        <T variant="label">Ten alt tonu</T>
        <View style={{ flexDirection: 'row', gap: Space.sm }}>
          {TONES.map((t) => {
            const on = profile.tone === t.id;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  updateProfile({ tone: t.id });
                }}
                style={[styles.tone, { borderColor: on ? p.inverse : p.separator, backgroundColor: p.card }]}>
                <View style={{ flexDirection: 'row' }}>
                  <View style={[styles.toneDot, { backgroundColor: t.a }]} />
                  <View style={[styles.toneDot, { backgroundColor: t.b, marginLeft: -5 }]} />
                </View>
                <Text style={{ color: p.text, fontWeight: '600', fontSize: 14 }}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <T variant="caption">Bilek damarların yeşilimsiyse sıcak, mavimsiyse soğuk ton. Takı önerileri ve manken rengi buna göre değişir.</T>

        <T variant="label">Sevdiğin tarzlar</T>
        <View style={styles.wrap}>
          {STYLES.map((s) => {
            const id = s.toLocaleLowerCase('tr');
            const on = profile.styles.includes(id);
            return (
              <Chip
                key={s}
                accent
                label={s}
                selected={on}
                onPress={() =>
                  updateProfile({ styles: on ? profile.styles.filter((x) => x !== id) : [...profile.styles, id] })
                }
              />
            );
          })}
        </View>
      </Card>

      <View style={[styles.premium, { backgroundColor: '#1C1B1A' }]}>
        <View style={styles.badge}>
          <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1, color: '#1C1B1A' }}>PREMIUM</Text>
        </View>
        <T variant="title" style={{ color: '#FFFFFF' }}>
          Manken sen ol
        </T>
        <Text style={{ color: '#D9D3CA', fontSize: 14, lineHeight: 20 }}>
          Boydan bir fotoğrafını çek; manken senin vücut hatlarını alsın, kombinleri kendi üstünde gör.
        </Text>
        <Button
          kind="secondary"
          label="Yakında"
          style={{ alignSelf: 'flex-start', minHeight: 40 }}
          onPress={() => Alert.alert('Yakında', 'Kişiye özel manken premium sürümle gelecek.')}
        />
      </View>

      <Card style={{ backgroundColor: p.accentSoft, flexDirection: 'row', gap: Space.md }}>
        <SymbolView name="lock" size={20} tintColor={p.accent} />
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="headline" style={{ color: p.accentText }}>
            Verilerin sende
          </T>
          <T variant="caption" style={{ color: p.accentText }}>
            Gardırobun ve ölçülerin yalnızca bu telefonda saklanır. İstediğin an silebilirsin.
          </T>
        </View>
      </Card>

      <Button
        kind="secondary"
        label="Tüm verilerimi sil"
        onPress={() =>
          Alert.alert('Tüm veriler silinsin mi?', 'Gardırobun, ölçülerin ve geçmişin silinir; örnek gardıroba dönülür.', [
            { text: 'Vazgeç', style: 'cancel' },
            {
              text: 'Sil',
              style: 'destructive',
              onPress: () => {
                resetAll();
                setH(168);
                setW(62);
              },
            },
          ])
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stageToggle: { position: 'absolute', top: 8, left: 8, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  stage: {
    width: 140,
    height: 300,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 6,
    overflow: 'hidden',
  },
  sliderHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  value: { fontSize: 18, fontWeight: '700' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  tone: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 2,
  },
  toneDot: { width: 18, height: 18, borderRadius: 9 },
  premium: { borderRadius: Radius.lg, padding: Space.lg, gap: Space.sm, borderCurve: 'continuous' },
  badge: { alignSelf: 'flex-start', backgroundColor: '#E7CFA0', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
