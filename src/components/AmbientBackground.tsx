import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { APP_COLORS } from '../theme/genreThemes';

/** Off-white background with two soft pastel glows – gives the glass panels something to blur. */
export function AmbientBackground({
  colors = ['#DCE0FA', '#F6E3D6'],
  children,
}: {
  colors?: [string, string];
  children?: React.ReactNode;
}) {
  const { width: W, height: H } = useWindowDimensions();
  return (
    <View style={styles.root}>
      <Svg style={StyleSheet.absoluteFill} width={W} height={H} pointerEvents="none">
        <Defs>
          <RadialGradient id="a" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors[0]} stopOpacity={0.95} />
            <Stop offset="1" stopColor={colors[0]} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="b" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors[1]} stopOpacity={0.9} />
            <Stop offset="1" stopColor={colors[1]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={W * 0.1} cy={H * 0.12} r={W * 0.85} fill="url(#a)" />
        <Circle cx={W * 0.95} cy={H * 0.7} r={W * 0.9} fill="url(#b)" />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: APP_COLORS.bg },
});
