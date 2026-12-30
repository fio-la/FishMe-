import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchDetails, workUrl } from '../../api/openLibrary';
import { useBookDetails } from '../../api/useBookDetails';
import { AmbientBackground } from '../../components/AmbientBackground';
import { BookCover } from '../../components/BookCover';
import { CommentItem, CommentsView } from '../../components/CommentsView';
import { Fishes } from '../../components/Fishes';
import { Glass } from '../../components/Glass';
import { StatsPanel } from '../../components/StatsPanel';
import { SwipeCard, SwipeCardHandle } from '../../components/SwipeCard';
import { computeStats, formatCount } from '../../data/stats';
import { Book, BookDetails, Rating } from '../../data/types';
import { useAppStore } from '../../store/AppStore';
import { APP_COLORS, GENRE_THEMES } from '../../theme/genreThemes';

/** Up to 3 BookSwipe comments; filled up with Open Library facts. */
function buildComments(book: Book, details: BookDetails | null, ratings: Rating[], nickname: string): CommentItem[] {
  const items: CommentItem[] = ratings
    .filter((r) => r.bookId === book.id && r.answer)
    .map((r) => ({ kind: 'comment', icon: '💬', title: nickname, text: r.answer }));

  if (book.firstSentence)
    items.push({ kind: 'fact', icon: '📖', title: 'The first sentence', text: `“${book.firstSentence}”` });
  items.push({
    kind: 'fact',
    icon: '👥',
    title: 'Open Library readers',
    text: `${formatCount(book.wantToRead)} want to read it, ${formatCount(book.currentlyReading)} are reading it right now and ${formatCount(book.alreadyRead)} have finished it.`,
  });
  const tags = (details?.subjects.length ? details.subjects : book.subjects)
    .filter((s) => s.length < 28 && !/fiction|general|accessible|protected|lending|nyt|new york times/i.test(s))
    .slice(0, 6);
  if (tags.length) items.push({ kind: 'fact', icon: '🏷️', title: 'Readers tag it as', text: tags.join(' · ') });
  const facts = [book.year && `First published in ${book.year}`, book.pages && `about ${book.pages} pages`]
    .filter(Boolean)
    .join(', ');
  if (facts) items.push({ kind: 'fact', icon: '🗓️', title: 'Good to know', text: facts + '.' });
  return items.slice(0, 3);
}

export default function SwipeScreen() {
  const { deck, swipeLeft, swipeRight, ratings, resetSwipes, loading, error, retry, user } = useAppStore();
  const { width: W, height: H } = useWindowDimensions();
  const [mode, setMode] = useState<'book' | 'comments'>('book');
  const cardRef = useRef<SwipeCardHandle>(null);

  const maxStats = H / 2; // the statistics widget can only be pulled down half the screen
  const statsY = useSharedValue(0);

  const book = deck[0];
  const nextBook = deck[1];
  const { details, loading: detailsLoading } = useBookDetails(book?.id);
  // prefetch the next blurb so flipping feels instant
  if (nextBook) fetchDetails(nextBook.id).catch(() => {});

  const comments = useMemo(
    () => (book ? buildComments(book, details, ratings, user?.nickname ?? 'You') : []),
    [book, details, ratings, user?.nickname],
  );

  const cardH = Math.min(H * 0.4, Math.min(W * 0.6, 270) * 1.5);
  const cardW = cardH / 1.5;

  const closeStats = usePanGesture({
    onUpdate: (e) => {
      statsY.value = Math.max(0, Math.min(maxStats, maxStats + e.translationY));
    },
    onDeactivate: (e) => {
      statsY.value = withSpring(e.translationY < -60 ? 0 : maxStats, { damping: 18 });
    },
  });

  const statsStyle = useAnimatedStyle(() => ({
    opacity: statsY.value > 1 ? 1 : 0,
    transform: [{ translateY: statsY.value - maxStats }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: (statsY.value / maxStats) * 0.25,
    pointerEvents: statsY.value > 5 ? 'auto' : 'none',
  }));

  if (!book) {
    return (
      <AmbientBackground>
        <SafeAreaView style={[styles.safe, styles.center]}>
          {loading ? (
            <>
              <ActivityIndicator color={APP_COLORS.primary} size="large" />
              <Text style={styles.emptyText}>Finding books on Open Library…</Text>
            </>
          ) : (
            <Glass strong style={styles.emptyCard}>
              <Text style={{ fontSize: 44, textAlign: 'center' }}>{error ? '📡' : '🐟'}</Text>
              <Text style={styles.emptyTitle}>{error ? 'No connection' : 'You have seen all books!'}</Text>
              <Text style={styles.emptyText}>
                {error ?? 'Pick more genres or give the skipped books another chance.'}
              </Text>
              {error ? (
                <Pressable style={styles.primaryBtn} onPress={retry}>
                  <Text style={styles.primaryBtnText}>Try again</Text>
                </Pressable>
              ) : (
                <Pressable style={styles.primaryBtn} onPress={resetSwipes}>
                  <Text style={styles.primaryBtnText}>Show skipped books again</Text>
                </Pressable>
              )}
              <Pressable style={styles.secondaryBtn} onPress={() => router.push('/genres')}>
                <Text style={styles.secondaryBtnText}>Change genres</Text>
              </Pressable>
            </Glass>
          )}
        </SafeAreaView>
      </AmbientBackground>
    );
  }

  const t = GENRE_THEMES[book.genre];
  const stats = computeStats(book, ratings);

  const onSwiped = (dir: 'left' | 'right') => {
    setMode('book');
    if (dir === 'right') swipeRight(book);
    else swipeLeft(book);
  };

  const summary =
    details?.summary ??
    (detailsLoading ? null : book.firstSentence ? `It begins: “${book.firstSentence}”` : 'No summary available yet.');

  return (
    <AmbientBackground colors={t.blobs}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        {/* top row: genre (left) + settings (right) */}
        <View style={styles.topRow}>
          <Glass radius={18} style={styles.genreChip} shadow={false}>
            <Text style={[styles.genreText, { color: t.accent }]}>
              {t.emoji}  {book.genre}
            </Text>
          </Glass>
          <Pressable onPress={() => router.push('/genres')} hitSlop={10} accessibilityLabel="Change genres">
            <Glass radius={20} style={styles.iconBtn} shadow={false}>
              <Text style={styles.iconText}>⚙︎</Text>
            </Glass>
          </Pressable>
        </View>

        {mode === 'book' ? (
          <>
            {/* 3-sentence summary above the book */}
            <Glass style={styles.summaryCard} shadow={false}>
              <Text style={[styles.summaryLabel, { color: t.accent }]}>In three sentences</Text>
              {summary ? (
                <Text style={[styles.summary, { fontFamily: t.font }]} numberOfLines={5}>
                  {summary}
                </Text>
              ) : (
                <View style={{ gap: 6, paddingVertical: 4 }}>
                  <View style={styles.skeleton} />
                  <View style={styles.skeleton} />
                  <View style={[styles.skeleton, { width: '60%' }]} />
                </View>
              )}
            </Glass>

            <View style={styles.cardArea}>
              {nextBook && (
                <View style={[styles.behind, { width: cardW, height: cardH }]}>
                  <BookCover book={nextBook} width={cardW} height={cardH} />
                </View>
              )}
              <SwipeCard
                key={book.id}
                ref={cardRef}
                book={book}
                theme={t}
                blurb={details?.blurb}
                blurbLoading={detailsLoading}
                width={cardW}
                height={cardH}
                screenWidth={W}
                statsY={statsY}
                maxStats={maxStats}
                onSwiped={onSwiped}
                onSwipeUp={() => setMode('comments')}
              />
            </View>

            <View style={styles.meta}>
              <Text style={styles.title} numberOfLines={1}>
                {book.title}
              </Text>
              <Text style={styles.author} numberOfLines={1}>
                {book.author}
                {book.year ? ` · ${book.year}` : ''}
                {book.pages ? ` · ${book.pages} p.` : ''}
              </Text>
              {stats.ratingCount > 0 && (
                <View style={styles.ratingRow}>
                  <Fishes value={stats.fishRating} size={13} />
                  <Text style={styles.ratingText}>
                    {stats.fishRating.toFixed(1)} · {formatCount(stats.ratingCount)}
                  </Text>
                </View>
              )}
            </View>
          </>
        ) : (
          <CommentsView key={book.id} comments={comments} theme={t} onDone={() => setMode('book')} />
        )}

        {/* bottom row: quick buttons + read button bottom right */}
        <View style={styles.bottomRow}>
          <View style={styles.actions}>
            <Pressable onPress={() => cardRef.current?.swipe('left')} accessibilityLabel="Not interested">
              <Glass radius={28} style={styles.round} strong>
                <Text style={[styles.roundText, { color: APP_COLORS.nope }]}>✕</Text>
              </Glass>
            </Pressable>
            <Pressable onPress={() => cardRef.current?.swipe('right')} accessibilityLabel="Save to my list">
              <Glass radius={28} style={styles.round} strong>
                <Text style={[styles.roundText, { color: APP_COLORS.like }]}>♥</Text>
              </Glass>
            </Pressable>
          </View>
          <Pressable style={styles.readBtn} onPress={() => Linking.openURL(workUrl(book.id))}>
            <Text style={styles.readText}>Read</Text>
            <Text style={styles.readArrow}>↗</Text>
          </Pressable>
        </View>
        {mode === 'book' && <Text style={styles.hint}>tap to flip · ↑ comments · ↓ statistics</Text>}
      </SafeAreaView>

      {/* pull-down statistics widget (max. half the screen) */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
        <Pressable style={{ flex: 1 }} onPress={() => (statsY.value = withSpring(0, { damping: 18 }))} />
      </Animated.View>
      <GestureDetector gesture={closeStats}>
        <Animated.View style={[styles.stats, { height: maxStats }, statsStyle]}>
          {/* pushed up 40px so only the bottom corners look rounded */}
          <Glass strong radius={28} style={[StyleSheet.absoluteFill, { top: -40 }]} shadow={false} />
          <SafeAreaView edges={['top']} style={{ flex: 1 }}>
            <View style={styles.statsInner}>
              <Text style={styles.statsTitle} numberOfLines={1}>
                {book.title}
              </Text>
              <StatsPanel stats={stats} theme={t} />
            </View>
            <View style={styles.grabber} />
          </SafeAreaView>
        </Animated.View>
      </GestureDetector>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  genreChip: { paddingHorizontal: 14, paddingVertical: 8 },
  genreText: { fontWeight: '700', fontSize: 14 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 20, color: APP_COLORS.muted },
  summaryCard: { marginHorizontal: 20, marginTop: 12, paddingHorizontal: 16, paddingVertical: 12 },
  summaryLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 4 },
  summary: { fontSize: 14.5, lineHeight: 21, color: APP_COLORS.text },
  skeleton: { height: 12, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.06)' },
  cardArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  behind: { position: 'absolute', transform: [{ scale: 0.92 }, { translateY: 16 }], opacity: 0.5 },
  meta: { alignItems: 'center', paddingHorizontal: 24, gap: 2, marginBottom: 6 },
  title: { fontSize: 19, fontWeight: '800', color: APP_COLORS.text },
  author: { fontSize: 14, color: APP_COLORS.muted },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  ratingText: { fontSize: 12, color: APP_COLORS.muted, fontVariant: ['tabular-nums'] },
  hint: { textAlign: 'center', fontSize: 11, color: APP_COLORS.faint, marginBottom: 6 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 6,
  },
  actions: { flexDirection: 'row', gap: 12 },
  round: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  roundText: { fontSize: 22, fontWeight: '700' },
  readBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: APP_COLORS.text,
    borderRadius: 28,
    paddingHorizontal: 24,
    height: 56,
  },
  readText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  readArrow: { color: 'rgba(255,255,255,0.7)', fontSize: 15 },
  backdrop: { backgroundColor: '#1D1D1F' },
  stats: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  statsInner: { flex: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 4 },
  statsTitle: { fontWeight: '800', fontSize: 17, color: APP_COLORS.text, marginBottom: 10 },
  grabber: {
    width: 40,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 8,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  emptyCard: { padding: 24, alignSelf: 'stretch', gap: 8 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: APP_COLORS.text, textAlign: 'center' },
  emptyText: { fontSize: 15, color: APP_COLORS.muted, textAlign: 'center', marginVertical: 8 },
  primaryBtn: {
    backgroundColor: APP_COLORS.text,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondaryBtn: {
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  secondaryBtnText: { color: APP_COLORS.text, fontWeight: '600', fontSize: 16 },
});
