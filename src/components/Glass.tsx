import { BlurView } from 'expo-blur';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { APP_COLORS, SHADOW } from '../theme/genreThemes';

/**
 * Frosted-glass panel. iOS & web use a real blur; Android gets a translucent white
 * fallback (real blur on Android needs a BlurTargetView setup and costs performance).
 */
export function Glass({
  children,
  style,
  radius = 22,
  strong = false,
  shadow = true,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  strong?: boolean;
  shadow?: boolean;
}) {
  const fill = strong ? APP_COLORS.glassStrong : APP_COLORS.glass;
  return (
    <View style={[shadow && SHADOW, { borderRadius: radius }, style]}>
      <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius }]} pointerEvents="none">
        {Platform.OS !== 'android' && <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />}
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: Platform.OS === 'android' ? APP_COLORS.glassStrong : fill, borderRadius: radius },
            styles.border,
          ]}
        />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  border: { borderWidth: 1, borderColor: APP_COLORS.glassBorder },
});
