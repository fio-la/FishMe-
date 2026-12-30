import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../../components/AmbientBackground';
import { BookCover } from '../../components/BookCover';
import { Fishes } from '../../components/Fishes';
import { Glass } from '../../components/Glass';
import { Dimension, DIMENSIONS } from '../../data/types';
import { useAppStore } from '../../store/AppStore';
import { APP_COLORS, GENRE_THEMES } from '../../theme/genreThemes';

/** One question per book – rotated so it doesn't get boring. */
const QUESTIONS = [
  'Which character would you like to have coffee with, and why?',
  'Which moment of the book stuck with you the most?',
  'Who would you recommend this book to?',
  'Describe the book in three words.',
];

const DIM_HINTS: Record<Dimension, [string, string]> = {
  spice: ['none', 'very spicy'],
  addiction: ['easy to put down', "couldn't stop"],
  language: ['simple', 'rich & complex'],
  ending: ['disappointing', 'perfect'],
  readingEase: ['hard work', 'flies by'],
};

export default function RateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addRating, books } = useAppStore();
  const book = books[id];

  const [answer, setAnswer] = useState('');
  const [dims, setDims] = useState<Partial<Record<Dimension, number>>>({});
  const [finished, setFinished] = useState<boolean | null>(null);
  const [fishes, setFishes] = useState(0);

  if (!book) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: APP_COLORS.bg }}>
        <Text style={{ padding: 24 }}>Book not found.</Text>
      </SafeAreaView>
    );
  }

  const t = GENRE_THEMES[book.genre];
  const question = QUESTIONS[book.id.charCodeAt(book.id.length - 2) % QUESTIONS.length];

  // step by step: answer → dimensions → finished? → fishes
  const step1 = answer.trim().length > 0;
  const step2 = step1 && DIMENSIONS.every((d) => dims[d.key]);
  const step3 = step2 && finished !== null;
  const complete = step3 && fishes > 0;

  const save = () => {
    if (!complete) return;
    addRating({
      bookId: book.id,
      question,
      answer: answer.trim(),
      dimensions: dims as Record<Dimension, number>,
      finished: !!finished,
      fishes,
      date: new Date().toISOString(),
    });
    router.back();
  };

  return (
    <AmbientBackground colors={t.blobs}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.head}>
              <BookCover book={book} width={64} height={96} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.kicker, { color: t.accent }]}>Rate your read</Text>
                <Text style={styles.title} numberOfLines={2}>
                  {book.title}
                </Text>
                <Text style={styles.author}>{book.author}</Text>
              </View>
            </View>

            {/* 1 – question */}
            <Section n={1} title={question} active done={step1}>
              <TextInput
                style={styles.input}
                value={answer}
                onChangeText={setAnswer}
                placeholder="Your answer… (other readers will see it with your nickname)"
                placeholderTextColor={APP_COLORS.faint}
                multiline
              />
            </Section>

            {/* 2 – dimensions */}
            <Section n={2} title="Rate each dimension" active={step1} done={step2}>
              {DIMENSIONS.map(({ key, label }) => (
                <View key={key} style={styles.dimRow}>
                  <View style={styles.dimHead}>
                    <Text style={styles.dimLabel}>{label}</Text>
                    <Text style={styles.dimHint}>
                      {DIM_HINTS[key][0]} → {DIM_HINTS[key][1]}
                    </Text>
                  </View>
                  <View style={styles.scale}>
                    {[1, 2, 3, 4, 5].map((v) => {
                      const on = dims[key] === v;
                      return (
                        <Pressable
                          key={v}
                          onPress={() => setDims((d) => ({ ...d, [key]: v }))}
                          style={[styles.dot, on && { backgroundColor: t.accent, borderColor: t.accent }]}
                          accessibilityLabel={`${label} ${v}`}
                        >
                          <Text style={[styles.dotText, on && { color: '#fff' }]}>{v}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </Section>

            {/* 3 – finished? */}
            <Section n={3} title="Did you finish the book?" active={step2} done={step3}>
              <View style={styles.yesNo}>
                {[
                  { v: true, label: 'Yes, finished', icon: '✅' },
                  { v: false, label: 'Stopped reading', icon: '✋' },
                ].map((o) => (
                  <Pressable
                    key={String(o.v)}
                    onPress={() => setFinished(o.v)}
                    style={[styles.choice, finished === o.v && { borderColor: t.accent, backgroundColor: t.tint }]}
                  >
                    <Text style={{ fontSize: 20 }}>{o.icon}</Text>
                    <Text style={styles.choiceText}>{o.label}</Text>
                  </Pressable>
                ))}
              </View>
            </Section>

            {/* 4 – overall rating */}
            <Section n={4} title="Overall rating" active={step3} done={complete}>
              <View style={{ alignItems: 'center', paddingVertical: 4, gap: 6 }}>
                <Fishes value={fishes} size={34} onChange={setFishes} />
                <Text style={styles.dimHint}>{fishes ? `${fishes} of 5 fishes` : 'Tap the fishes'}</Text>
              </View>
            </Section>

            <Pressable style={[styles.button, !complete && { opacity: 0.3 }]} disabled={!complete} onPress={save}>
              <Text style={styles.buttonText}>Save rating</Text>
            </Pressable>
            <Pressable onPress={() => router.back()} style={{ alignSelf: 'center', padding: 12 }}>
              <Text style={{ color: APP_COLORS.muted }}>Skip for now</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AmbientBackground>
  );
}

function Section({
  n,
  title,
  active,
  done,
  children,
}: {
  n: number;
  title: string;
  active: boolean;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <Glass strong style={[styles.section, !active && { opacity: 0.45 }]}>
      <View pointerEvents={active ? 'auto' : 'none'} style={{ gap: 12 }}>
        <View style={styles.sectionHead}>
          <View style={[styles.stepBadge, done && { backgroundColor: APP_COLORS.like }]}>
            <Text style={styles.stepText}>{done ? '✓' : n}</Text>
          </View>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        {children}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  head: { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 8 },
  kicker: { fontWeight: '700', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: '800', color: APP_COLORS.text, letterSpacing: -0.3 },
  author: { color: APP_COLORS.muted },
  section: { padding: 16, marginTop: 14 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: APP_COLORS.text,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: APP_COLORS.text, lineHeight: 22 },
  input: {
    minHeight: 84,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 14,
    padding: 12,
    fontSize: 15,
    textAlignVertical: 'top',
    color: APP_COLORS.text,
  },
  dimRow: { gap: 8, marginBottom: 4 },
  dimHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  dimLabel: { fontWeight: '600', color: APP_COLORS.text },
  dimHint: { fontSize: 11, color: APP_COLORS.faint },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  dot: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: APP_COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontWeight: '700', color: APP_COLORS.muted },
  yesNo: { flexDirection: 'row', gap: 10 },
  choice: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: APP_COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 4,
  },
  choiceText: { fontWeight: '600', color: APP_COLORS.text },
  button: {
    backgroundColor: APP_COLORS.text,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
