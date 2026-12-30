import { forwardRef, useImperativeHandle, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Book } from '../data/types';
import { APP_COLORS, GenreTheme } from '../theme/genreThemes';
import { BookCover } from './BookCover';

export type SwipeCardHandle = { swipe: (dir: 'left' | 'right') => void };

type Props = {
  book: Book;
  theme: GenreTheme;
  /** Three-sentence summary from Open Library */
  summary?: string;
  summaryLoading?: boolean;
  width: number;
  height: number;
  screenWidth: number;
  /** Shared value (0 … maxStats) that drives the pull-down statistics widget. */
  statsY: SharedValue<number>;
  maxStats: number;
  onSwiped: (dir: 'left' | 'right') => void;
  onSwipeUp: () => void;
};

const AXIS_NONE = 0;
const AXIS_X = 1;
const AXIS_Y = 2;

export const SwipeCard = forwardRef<SwipeCardHandle, Props>(function SwipeCard(
  { book, theme, summary, summaryLoading, width, height, screenWidth, statsY, maxStats, onSwiped, onSwipeUp },
  ref,
) {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const flip = useSharedValue(0); // 0 = front, 180 = back
  const axis = useSharedValue(AXIS_NONE);

  // keep callbacks fresh inside memoised gesture handlers
  const cb = useRef({ onSwiped, onSwipeUp });
  cb.current = { onSwiped, onSwipeUp };
  const swiped = (dir: 'left' | 'right') => cb.current.onSwiped(dir);
  const swipedUp = () => cb.current.onSwipeUp();

  const flyOut = (dir: 'left' | 'right') => {
    'worklet';
    const to = (dir === 'right' ? 1 : -1) * screenWidth * 1.5;
    tx.value = withTiming(to, { duration: 260 }, () => scheduleOnRN(swiped, dir));
  };

  useImperativeHandle(ref, () => ({ swipe: (dir) => flyOut(dir) }));

  const pan = usePanGesture({
    minDistance: 8,
    onBegin: () => {
      axis.value = AXIS_NONE;
    },
    onUpdate: (e) => {
      if (axis.value === AXIS_NONE) {
        // lock the direction once the finger has clearly moved
        if (Math.max(Math.abs(e.translationX), Math.abs(e.translationY)) < 6) return;
        axis.value = Math.abs(e.translationX) > Math.abs(e.translationY) ? AXIS_X : AXIS_Y;
      }
      if (axis.value === AXIS_X) {
        tx.value = e.translationX;
        ty.value = e.translationY * 0.2;
      } else if (e.translationY > 0) {
        // pull down -> statistics widget (max. half the screen)
        statsY.value = Math.min(e.translationY * 1.1, maxStats);
      } else {
        // push up -> preview comments
        ty.value = e.translationY * 0.4;
      }
    },
    onDeactivate: (e) => {
      if (axis.value === AXIS_X) {
        const goRight = e.translationX > 110 || e.velocityX > 900;
        const goLeft = e.translationX < -110 || e.velocityX < -900;
        if (goRight) flyOut('right');
        else if (goLeft) flyOut('left');
        else {
          tx.value = withSpring(0);
          ty.value = withSpring(0);
        }
      } else {
        if (e.translationY > 0) {
          statsY.value = withSpring(statsY.value > maxStats * 0.35 ? maxStats : 0, { damping: 18 });
        } else if (e.translationY < -70 || e.velocityY < -800) {
          scheduleOnRN(swipedUp);
        }
        ty.value = withSpring(0);
      }
    },
  });

  const tap = useTapGesture({
    onDeactivate: (e) => {
      if (e.canceled) return;
      flip.value = withTiming(flip.value > 90 ? 0 : 180, { duration: 450 });
    },
  });

  const gesture = useExclusiveGestures(pan, tap);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { rotate: `${interpolate(tx.value, [-screenWidth, screenWidth], [-18, 18])}deg` },
    ],
  }));

  const frontStyle = useAnimatedStyle(() => ({
    opacity: flip.value < 90 ? 1 : 0,
    transform: [{ perspective: 1000 }, { rotateY: `${flip.value}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: flip.value >= 90 ? 1 : 0,
    transform: [{ perspective: 1000 }, { rotateY: `${flip.value + 180}deg` }],
  }));

  const likeStyle = useAnimatedStyle(() => ({ opacity: interpolate(tx.value, [20, 120], [0, 1], 'clamp') }));
  const nopeStyle = useAnimatedStyle(() => ({ opacity: interpolate(tx.value, [-120, -20], [1, 0], 'clamp') }));
  const summarySentences = summary
    ? (summary.match(/[^.!?]+[.!?]+["'’”)\]]*/g) ?? [summary]).map((sentence) => sentence.trim()).filter(Boolean)
    : [];

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[{ width, height }, cardStyle]}>
        <Animated.View style={[styles.face, frontStyle]}>
          <BookCover book={book} width={width} height={height} />
        </Animated.View>
        <Animated.View style={[styles.face, styles.back, backStyle]}>
          <Text style={[styles.backLabel, { color: theme.accent }]}>In Three Sentences</Text>
          <Text style={[styles.backTitle, { fontFamily: theme.font }]} numberOfLines={2}>
            {book.title}
          </Text>
          <View style={{ flex: 1 }}>
            {summarySentences.length ? (
              <View style={styles.summaryList}>
                {summarySentences.slice(0, 3).map((sentence, index) => (
                  <View key={`${index}-${sentence}`} style={styles.summaryItem}>
                    <Text style={[styles.bullet, { color: theme.accent }]}>•</Text>
                    <Text style={[styles.blurb, styles.summaryText, { fontFamily: theme.font }]}>{sentence}</Text>
                  </View>
                ))}
              </View>
            ) : summaryLoading ? (
              <ActivityIndicator color={theme.accent} style={{ marginTop: 20 }} />
            ) : (
              <Text style={[styles.blurb, { color: APP_COLORS.muted }]}>
                Open Library has no summary for this book yet.
              </Text>
            )}
          </View>
          <Text style={styles.backHint}>Tap to turn back</Text>
        </Animated.View>

        <Animated.View style={[styles.stamp, styles.like, likeStyle]} pointerEvents="none">
          <Text style={[styles.stampText, { color: APP_COLORS.like }]}>WANT</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.nope, nopeStyle]} pointerEvents="none">
          <Text style={[styles.stampText, { color: APP_COLORS.nope }]}>NOPE</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  face: {
    ...StyleSheet.absoluteFill,
    backfaceVisibility: 'hidden',
    borderRadius: 14,
    backgroundColor: '#fff',
    shadowColor: '#1D1D1F',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10,
  },
  back: { padding: 18, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)' },
  backLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2 },
  backTitle: { fontSize: 17, fontWeight: '700', color: APP_COLORS.text, marginTop: 2, marginBottom: 8 },
  blurb: { color: APP_COLORS.text, fontSize: 13, lineHeight: 19 },
  summaryList: { gap: 8 },
  summaryItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  bullet: { fontSize: 15, lineHeight: 19, fontWeight: '800' },
  summaryText: { flex: 1 },
  backHint: { color: APP_COLORS.faint, fontSize: 11, textAlign: 'center', marginTop: 6 },
  stamp: {
    position: 'absolute',
    top: 22,
    borderWidth: 2.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  like: { left: 16, borderColor: APP_COLORS.like, transform: [{ rotate: '-12deg' }] },
  nope: { right: 16, borderColor: APP_COLORS.nope, transform: [{ rotate: '12deg' }] },
  stampText: { fontSize: 24, fontWeight: '800', letterSpacing: 1 },
});
