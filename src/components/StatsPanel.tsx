import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { formatCount } from '../data/stats';
import { BookStats, DIMENSIONS } from '../data/types';
import { APP_COLORS, GenreTheme } from '../theme/genreThemes';
import { Fishes } from './Fishes';

/** Three-part statistics widget: dimension bars (top), finished donut + fish rating (bottom). */
export function StatsPanel({ stats, theme }: { stats: BookStats; theme: GenreTheme }) {
  const pct = stats.started ? stats.finished / stats.started : 0;
  const R = 32;
  const C = 2 * Math.PI * R;

  return (
    <View style={styles.wrap}>
      {/* 1 – bar graph of the dimensions */}
      <View style={styles.bars}>
        <View style={styles.headRow}>
          <Text style={styles.section}>Dimensions</Text>
          {stats.estimated && (
            <View style={[styles.badge, { backgroundColor: theme.tint }]}>
              <Text style={[styles.badgeText, { color: theme.accent }]}>estimated · rate it to improve</Text>
            </View>
          )}
        </View>
        {DIMENSIONS.map(({ key, label }) => {
          const v = stats.dimensions[key];
          return (
            <View key={key} style={styles.barRow}>
              <Text style={styles.barLabel}>{label}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${(v / 5) * 100}%`, backgroundColor: theme.accent }]} />
              </View>
              <Text style={styles.barValue}>{v.toFixed(1)}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.bottom}>
        {/* 2 – circle diagram: how many finished */}
        <View style={[styles.cell, { backgroundColor: 'rgba(255,255,255,0.6)' }]}>
          <View style={styles.donut}>
            <Svg width={80} height={80} viewBox="0 0 80 80" style={StyleSheet.absoluteFill}>
              <Circle cx={40} cy={40} r={R} stroke={theme.tint} strokeWidth={9} fill="none" />
              <Circle
                cx={40}
                cy={40}
                r={R}
                stroke={theme.accent}
                strokeWidth={9}
                fill="none"
                strokeDasharray={`${C * pct} ${C}`}
                strokeLinecap="round"
                transform="rotate(-90 40 40)"
              />
            </Svg>
            <Text style={styles.donutText}>{Math.round(pct * 100)}%</Text>
          </View>
          <Text style={styles.caption}>
            finished · {formatCount(stats.finished)} of {formatCount(stats.started)}
          </Text>
        </View>

        {/* 3 – overall rating in fishes */}
        <View style={[styles.cell, { backgroundColor: 'rgba(255,255,255,0.6)' }]}>
          <Text style={styles.big}>{stats.ratingCount ? stats.fishRating.toFixed(1) : '–'}</Text>
          <Fishes value={stats.fishRating} size={17} />
          <Text style={styles.caption}>{formatCount(stats.ratingCount)} ratings</Text>
        </View>
      </View>
      <Text style={styles.source}>Reader numbers & ratings: Open Library + BookSwipe</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  section: { fontSize: 12, fontWeight: '700', color: APP_COLORS.muted, textTransform: 'uppercase', letterSpacing: 1 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 10, fontWeight: '600' },
  bars: { gap: 7 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 88, fontSize: 13, color: APP_COLORS.text },
  barTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.06)' },
  barFill: { height: '100%', borderRadius: 4 },
  barValue: { width: 26, fontSize: 12, textAlign: 'right', color: APP_COLORS.muted, fontVariant: ['tabular-nums'] },
  bottom: { flexDirection: 'row', flex: 1, gap: 10 },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 18, paddingVertical: 8 },
  donut: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  donutText: { fontSize: 16, fontWeight: '700', color: APP_COLORS.text },
  big: { fontSize: 28, fontWeight: '800', color: APP_COLORS.text },
  caption: { fontSize: 11, color: APP_COLORS.muted, textAlign: 'center' },
  source: { fontSize: 10, color: APP_COLORS.faint, textAlign: 'center' },
});
