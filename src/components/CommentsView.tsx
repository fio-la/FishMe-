import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { APP_COLORS, GenreTheme } from '../theme/genreThemes';
import { Glass } from './Glass';

/** A comment by a BookSwipe reader, or an Open Library fact card when there are fewer than 3 comments. */
export type CommentItem = { kind: 'comment' | 'fact'; icon: string; title: string; text: string };

const SLIDE = 260;

/**
 * Swipe-up subpage: three comments that ease in/out following the finger.
 * After the third comment (or a swipe down) we return to the book.
 */
export function CommentsView({
  comments,
  theme,
  onDone,
}: {
  comments: CommentItem[];
  theme: GenreTheme;
  onDone: () => void;
}) {
  const shown = comments.slice(0, 3);
  const [index, setIndex] = useState(0);
  const y = useSharedValue(0);
  // refs so the (memoised) gesture callbacks always see fresh values
  const indexRef = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const next = () => {
    if (indexRef.current >= shown.length - 1) {
      doneRef.current();
    } else {
      indexRef.current += 1;
      setIndex(indexRef.current);
      y.value = 0;
    }
  };
  const close = () => doneRef.current();

  const pan = usePanGesture({
    onUpdate: (e) => {
      y.value = e.translationY;
    },
    onDeactivate: (e) => {
      if (e.translationY < -70 || e.velocityY < -700) {
        y.value = withTiming(-SLIDE, { duration: 200 }, () => scheduleOnRN(next));
      } else if (e.translationY > 90) {
        scheduleOnRN(close);
      } else {
        y.value = withTiming(0);
      }
    },
  });

  const currentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [-SLIDE, 0, 120], [0, 1, 0.6], 'clamp'),
    transform: [
      { translateY: y.value },
      { scale: interpolate(y.value, [-SLIDE, 0], [0.85, 1], 'clamp') },
    ],
  }));

  const nextStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [-SLIDE, 0], [1, 0], 'clamp'),
    transform: [{ translateY: interpolate(y.value, [-SLIDE, 0], [0, SLIDE * 0.7], 'clamp') }],
  }));

  const card = (c: CommentItem, i: number) => (
    <Glass strong style={styles.bubble}>
      <View style={styles.cardHead}>
        <View style={[styles.avatar, { backgroundColor: theme.tint }]}>
          <Text style={{ fontSize: 16 }}>{c.icon}</Text>
        </View>
        <Text style={styles.nick} numberOfLines={1}>
          {c.title}
        </Text>
        <Text style={styles.counter}>
          {i + 1}/{shown.length}
        </Text>
      </View>
      <Text style={[styles.text, { fontFamily: c.kind === 'comment' ? theme.font : undefined }]}>
        {c.kind === 'comment' ? `“${c.text}”` : c.text}
      </Text>
    </Glass>
  );

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={styles.wrap} entering={FadeIn.duration(250)}>
        <Text style={styles.header}>What readers say</Text>
        <View style={styles.stage}>
          {index + 1 < shown.length && (
            <Animated.View key={`n${index}`} style={[styles.abs, nextStyle]}>
              {card(shown[index + 1], index + 1)}
            </Animated.View>
          )}
          <Animated.View key={`c${index}`} style={[styles.abs, currentStyle]}>
            {card(shown[index], index)}
          </Animated.View>
        </View>
        <View style={styles.dots}>
          {shown.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && { backgroundColor: theme.accent, width: 18 }]} />
          ))}
        </View>
        <Text style={styles.hint}>
          {index < shown.length - 1 ? 'Swipe up for the next one' : 'Swipe up to go back to the book'}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  header: { fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8, color: APP_COLORS.muted, fontWeight: '700' },
  stage: { width: '100%', height: 300, alignItems: 'center', justifyContent: 'center' },
  abs: { position: 'absolute', width: '100%', alignItems: 'center' },
  bubble: { width: '88%', padding: 20, gap: 14 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  nick: { flex: 1, fontSize: 14, fontWeight: '700', color: APP_COLORS.text },
  counter: { fontSize: 12, color: APP_COLORS.faint },
  text: { fontSize: 18, lineHeight: 26, color: APP_COLORS.text },
  dots: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.15)' },
  hint: { fontSize: 12, marginTop: 10, color: APP_COLORS.faint },
});
