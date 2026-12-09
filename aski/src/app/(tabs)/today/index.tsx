import { Stack } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { GarmentIcon } from '@/components/garment-icon';
import { Mannequin } from '@/components/mannequin';
import { RealStage } from '@/components/real-stage';
import { Button, Card, Chip, Screen, Segmented, T, tap } from '@/components/ui';
import { CATEGORY_LABELS, categoryOf } from '@/lib/garments';
import { lookFromItems, outfitItems, parseRequest, simpleRequest, suggestOutfits, type Request } from '@/lib/stylist';
import type { Category, Item, Occasion } from '@/lib/types';
import { useStore } from '@/state/store';
import { Radius, Space, usePalette } from '@/theme';

const QUICK: { label: string; occasion: Occasion }[] = [
  { label: 'Bana bırak', occasion: 'casual' },
  { label: 'İş', occasion: 'office' },
  { label: 'Akşam yemeği', occasion: 'evening' },
  { label: 'Gece / kulüp', occasion: 'party' },
  { label: 'Randevu', occasion: 'date' },
  { label: 'Düğün / davet', occasion: 'formal' },
  { label: 'Spor', occasion: 'sport' },
  { label: 'Yazlık', occasion: 'summer' },
];

const EXAMPLES = ['club için siyah bir şey', 'rahat ama şık', 'kapalı ve açık tonlar', 'yağmurlu ofis günü'];

const CUSTOM_ROWS: Category[] = ['top', 'bottom', 'outer', 'shoes', 'accessory'];

function greeting(d: Date) {
  const h = d.getHours();
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

export default function Today() {
  const p = usePalette();
  const { items, weather, profile, history, feedback, markWorn, giveFeedback } = useStore();
  const now = new Date();

  const [query, setQuery] = useState('');
  const [request, setRequest] = useState<Request>(() => simpleRequest('casual'));
  const [quick, setQuick] = useState<Occasion | null>('casual');
  const [view, setView] = useState(0);
  const [real, setReal] = useState(0);
  const [index, setIndex] = useState(0);
  const [hidden, setHidden] = useState<string[]>([]);
  const [custom, setCustom] = useState<Partial<Record<Category, string>>>(() => {
    const first = (c: Category) => items.find((i) => categoryOf(i.kind) === c)?.id;
    return {
      top: first('top'),
      bottom: first('bottom'),
      shoes: first('shoes'),
    };
  });

  const fbMap = useMemo(() => new Map(feedback.map((f) => [f.key, f.liked])), [feedback]);
  const outfits = useMemo(
    () => suggestOutfits(items, weather, request, profile, history, fbMap),
    [items, weather, request, profile, history, fbMap],
  );
  const outfit = outfits.length ? outfits[index % outfits.length] : undefined;
  const liked = outfit ? fbMap.get(outfit.key) : undefined;

  const reset = () => {
    setIndex(0);
    setHidden([]);
    setView(0);
  };
  const submit = (text = query) => {
    if (!text.trim()) return;
    setRequest(parseRequest(text));
    setQuick(null);
    reset();
  };

  const suggestedPieces = outfit ? outfitItems(outfit) : [];
  const customPieces = CUSTOM_ROWS.map((c) => items.find((i) => i.id === custom[c])).filter(Boolean) as Item[];
  const worn = view === 0 ? suggestedPieces.filter((i) => !hidden.includes(i.id)) : customPieces;
  const look = lookFromItems(worn);

  const dateLabel = now.toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <>
      <Stack.Screen options={{ title: greeting(now) }} />
      <Screen>
        <View style={styles.weatherRow}>
          <T variant="caption" style={{ textTransform: 'capitalize' }}>
            {dateLabel}
          </T>
          <View style={[styles.weatherPill, { backgroundColor: p.card, borderColor: p.separator }]}>
            <SymbolView name={weather.rainy ? 'cloud.rain' : 'cloud.sun'} size={18} tintColor={p.text} />
            <Text style={{ color: p.text, fontWeight: '700', fontSize: 14 }}>
              {Math.round(weather.tempC)}° {weather.description}
            </Text>
          </View>
        </View>
        {weather.sample && <T variant="caption">Hava durumu alınamadı, örnek veri gösteriliyor.</T>}

        <View style={{ gap: Space.sm }}>
          <T variant="headline">Bugün ne giymek istersin?</T>
          <View style={[styles.inputRow, { backgroundColor: p.card, borderColor: p.separator }]}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => submit()}
              placeholder="Aklındakini yaz, ona göre giydireyim"
              placeholderTextColor={p.textSecondary}
              returnKeyType="send"
              style={[styles.input, { color: p.text }]}
              accessibilityLabel="Kombin isteği"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kombin öner"
              onPress={() => submit()}
              style={({ pressed }) => [styles.send, { backgroundColor: p.accent, opacity: pressed ? 0.7 : 1 }]}
            >
              <SymbolView name="arrow.up" size={18} tintColor={p.onAccent} weight="bold" />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
            {QUICK.map((q) => (
              <Chip
                key={q.label}
                label={q.label}
                selected={quick === q.occasion}
                onPress={() => {
                  setQuick(q.occasion);
                  setQuery('');
                  setRequest(simpleRequest(q.occasion));
                  reset();
                }}
              />
            ))}
          </ScrollView>
          {request.understood.length > 0 && !quick && (
            <View style={styles.understood}>
              <SymbolView name="sparkles" size={14} tintColor={p.accent} />
              <T variant="caption">Anladığım:</T>
              {request.understood.map((u) => (
                <View key={u} style={[styles.tag, { backgroundColor: p.accentSoft }]}>
                  <Text
                    style={{
                      color: p.accentText,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {u}
                  </Text>
                </View>
              ))}
            </View>
          )}
          {request.unclear && (
            <Card muted style={{ gap: Space.sm }}>
              <T variant="callout" style={{ color: p.text }}>
                Tam anlayamadım, günlük bir kombin önerdim. Şöyle yazmayı deneyebilirsin:
              </T>
              <View style={styles.understood}>
                {EXAMPLES.map((e) => (
                  <Chip
                    key={e}
                    label={e}
                    selected={false}
                    onPress={() => {
                      setQuery(e);
                      submit(e);
                    }}
                  />
                ))}
              </View>
            </Card>
          )}
        </View>

        <Segmented values={['Önerilen kombin', 'Kendim giydireyim']} index={view} onChange={setView} />

        <Card style={{ padding: Space.md }}>
          <View style={styles.titleRow}>
            <T variant="title" style={{ flexShrink: 1 }}>
              {view === 0 ? (outfit?.title ?? 'Gardırobun yetersiz') : 'Kendi kombinin'}
            </T>
            <View style={[styles.tag, { backgroundColor: p.accentSoft }]}>
              <Text style={{ color: p.accentText, fontSize: 12, fontWeight: '700' }}>
                {view === 0 ? (outfit?.tag ?? '') : 'Gardırobundan'}
              </Text>
            </View>
          </View>
          <Segmented values={['Çizim manken', 'Gerçek manken']} index={real} onChange={setReal} />
          {real === 1 ? (
            <RealStage items={worn} height={460} />
          ) : (
            <View style={[styles.stage, { backgroundColor: p.stage }]}>
              <View style={[styles.measure, { backgroundColor: p.card }]}>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '600',
                    color: p.textSecondary,
                  }}
                >
                  {profile.heightCm} cm · {profile.weightKg} kg
                </Text>
              </View>
              <Mannequin
                heightCm={profile.heightCm}
                weightKg={profile.weightKg}
                gender={profile.gender}
                tone={profile.tone}
                look={look}
                height={380}
              />
            </View>
          )}

          {view === 0 && !outfit && (
            <T variant="callout">Kombin kurabilmem için en az bir üst, bir alt ve bir ayakkabı eklemelisin.</T>
          )}

          {view === 0 && outfit && (
            <>
              <T variant="caption">Parçaya dokun: mankenden çıkar ya da geri giydir.</T>
              <View style={styles.pieces}>
                {suggestedPieces.map((it) => {
                  const off = hidden.includes(it.id);
                  return (
                    <Pressable
                      key={it.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: !off }}
                      accessibilityLabel={`${it.name}, ${off ? 'çıkarıldı' : 'giyili'}`}
                      onPress={() => {
                        tap();
                        setHidden((h) => (off ? h.filter((x) => x !== it.id) : [...h, it.id]));
                      }}
                      style={[
                        styles.piece,
                        {
                          backgroundColor: off ? p.card : p.cardMuted,
                          borderColor: off ? p.border : p.cardMuted,
                          opacity: off ? 0.5 : 1,
                        },
                      ]}
                    >
                      <GarmentIcon item={it} size={28} />
                      <Text
                        style={{
                          color: p.text,
                          fontSize: 13,
                          fontWeight: '600',
                          textDecorationLine: off ? 'line-through' : 'none',
                        }}
                      >
                        {it.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Card muted style={{ gap: Space.sm }}>
                <T variant="headline">Neden bu kombin?</T>
                {outfit.reasons.map((r) => (
                  <View key={r} style={{ flexDirection: 'row', gap: Space.sm }}>
                    <SymbolView name="checkmark" size={14} tintColor={p.accent} weight="bold" style={{ marginTop: 3 }} />
                    <T variant="callout" style={{ flex: 1, color: p.text }}>
                      {r}
                    </T>
                  </View>
                ))}
              </Card>
            </>
          )}

          {view === 1 && (
            <View style={{ gap: Space.md }}>
              {CUSTOM_ROWS.map((cat) => {
                const options = items.filter((i) => categoryOf(i.kind) === cat);
                if (!options.length) return null;
                const canBeEmpty = cat === 'outer' || cat === 'accessory';
                return (
                  <View key={cat} style={{ gap: Space.xs }}>
                    <T variant="label">{CATEGORY_LABELS[cat]}</T>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
                      {canBeEmpty && (
                        <OptionTile
                          selected={!custom[cat]}
                          label="Yok"
                          onPress={() => setCustom((c) => ({ ...c, [cat]: undefined }))}
                        >
                          <Text
                            style={{
                              color: p.textSecondary,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            Yok
                          </Text>
                        </OptionTile>
                      )}
                      {options.map((it) => (
                        <OptionTile
                          key={it.id}
                          label={it.name}
                          selected={custom[cat] === it.id}
                          onPress={() => setCustom((c) => ({ ...c, [cat]: it.id }))}
                        >
                          <GarmentIcon item={it} size={42} />
                        </OptionTile>
                      ))}
                    </ScrollView>
                  </View>
                );
              })}
            </View>
          )}

          {(view === 1 || outfit) && (
            <Button
              label="Bugün bunu giyeceğim"
              onPress={() => {
                if (!worn.length) return;
                markWorn(worn.map((i) => i.id));
                Alert.alert('Kaydedildi', 'Bu parçaları önümüzdeki birkaç gün tekrar önermeyeceğim.');
              }}
            />
          )}
          {view === 0 && outfit && (
            <View style={{ flexDirection: 'row', gap: Space.sm }}>
              <Button
                kind="secondary"
                label="Başka öner"
                style={{ flex: 1 }}
                onPress={() => {
                  tap();
                  setIndex((i) => i + 1);
                  setHidden([]);
                }}
              />
              <IconButton
                name="hand.thumbsup"
                label="Beğendim"
                active={liked === true}
                onPress={() => giveFeedback(outfit.key, true)}
              />
              <IconButton
                name="hand.thumbsdown"
                label="Beğenmedim"
                active={liked === false}
                onPress={() => {
                  giveFeedback(outfit.key, false);
                  setIndex((i) => i + 1);
                }}
              />
            </View>
          )}
        </Card>
      </Screen>
    </>
  );
}

function OptionTile({
  children,
  selected,
  onPress,
  label,
}: {
  children: React.ReactNode;
  selected: boolean;
  onPress: () => void;
  label: string;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[
        styles.option,
        {
          backgroundColor: p.cardMuted,
          borderColor: selected ? p.inverse : p.cardMuted,
        },
      ]}
    >
      {children}
    </Pressable>
  );
}

function IconButton({
  name,
  label,
  active,
  onPress,
}: {
  name: 'hand.thumbsup' | 'hand.thumbsdown';
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        {
          backgroundColor: active ? p.accent : p.card,
          borderColor: active ? p.accent : p.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <SymbolView name={active ? (`${name}.fill` as const) : name} size={20} tintColor={active ? p.onAccent : p.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  weatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingLeft: 14,
    padding: 5,
    gap: Space.sm,
    borderCurve: 'continuous',
  },
  input: { flex: 1, fontSize: 16, minHeight: 40 },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: 4,
  },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  understood: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  stage: {
    height: 400,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  measure: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pieces: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  piece: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  option: {
    width: 60,
    height: 60,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  iconButton: {
    width: 50,
    height: 50,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
