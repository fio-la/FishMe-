import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../components/AmbientBackground';
import { Glass } from '../components/Glass';
import { ALL_GENRES, Genre } from '../data/types';
import { useAppStore } from '../store/AppStore';
import { APP_COLORS, GENRE_THEMES } from '../theme/genreThemes';

/** "Which genres do you like?" – pick several, or Random / All genres. */
export default function Genres() {
  const { genres, setGenres, user } = useAppStore();
  const [selected, setSelected] = useState<Genre[]>(genres ?? []);

  const toggle = (g: Genre) => setSelected((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g]));

  const done = (list: Genre[]) => {
    setGenres(list);
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const random = () => done([...ALL_GENRES].sort(() => Math.random() - 0.5).slice(0, 3));

  return (
    <AmbientBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.hello}>Hi {user?.nickname ?? 'reader'} 👋</Text>
          <Text style={styles.title}>Which genres do you like?</Text>
          <Text style={styles.subtitle}>
            We'll only suggest books from these genres. You can change this any time.
          </Text>

          <View style={styles.grid}>
            {ALL_GENRES.map((g) => {
              const t = GENRE_THEMES[g];
              const on = selected.includes(g);
              return (
                <Pressable
                  key={g}
                  onPress={() => toggle(g)}
                  style={styles.cell}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                >
                  <Glass
                    strong={on}
                    radius={22}
                    shadow={on}
                    style={[styles.chip, on && { borderColor: t.accent, backgroundColor: t.tint }]}
                  >
                    {on && (
                      <View style={[styles.check, { backgroundColor: t.accent }]}>
                        <Text style={styles.checkText}>✓</Text>
                      </View>
                    )}
                    <View style={[styles.emojiWrap, { backgroundColor: on ? '#fff' : t.tint }]}>
                      <Text style={styles.emoji}>{t.emoji}</Text>
                    </View>
                    <Text style={[styles.chipText, on && { color: t.accent }]}>{g}</Text>
                  </Glass>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.row}>
            <Pressable style={{ flex: 1 }} onPress={random}>
              <Glass radius={16} style={styles.secondary}>
                <Text style={styles.secondaryText}>🎲  Random</Text>
              </Glass>
            </Pressable>
            <Pressable style={{ flex: 1 }} onPress={() => done([...ALL_GENRES])}>
              <Glass radius={16} style={styles.secondary}>
                <Text style={styles.secondaryText}>✨  All genres</Text>
              </Glass>
            </Pressable>
          </View>

          <Pressable
            style={[styles.button, selected.length === 0 && { opacity: 0.3 }]}
            disabled={selected.length === 0}
            onPress={() => done(selected)}
          >
            <Text style={styles.buttonText}>
              Start swiping{selected.length ? ` · ${selected.length} selected` : ''}
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20 },
  hello: { fontSize: 15, color: APP_COLORS.muted, marginTop: 12 },
  title: { fontSize: 28, fontWeight: '800', color: APP_COLORS.text, marginTop: 4, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: APP_COLORS.muted, marginTop: 6, marginBottom: 22, lineHeight: 21 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  cell: { width: '50%', padding: 5 },
  chip: { paddingVertical: 18, alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: 'transparent' },
  check: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  emojiWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 24 },
  chipText: { fontSize: 15, fontWeight: '700', color: APP_COLORS.text },
  row: { flexDirection: 'row', gap: 10, marginTop: 16 },
  secondary: { paddingVertical: 14, alignItems: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '600', color: APP_COLORS.text },
  button: {
    backgroundColor: APP_COLORS.text,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
