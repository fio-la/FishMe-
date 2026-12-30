import { Pressable, StyleSheet, Text, View } from 'react-native';

/** Rating in fishes 🐟 (1–5). Pass `onChange` to make it interactive. */
export function Fishes({
  value,
  size = 22,
  onChange,
}: {
  value: number;
  size?: number;
  onChange?: (v: number) => void;
}) {
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        const fish = (
          <View style={{ width: size * 1.25, height: size * 1.3 }}>
            <Text style={[styles.fish, { fontSize: size, opacity: 0.2 }]}>🐟</Text>
            <View style={[styles.clip, { width: `${fill * 100}%` }]}>
              <Text style={[styles.fish, { fontSize: size }]}>🐟</Text>
            </View>
          </View>
        );
        return onChange ? (
          <Pressable key={i} onPress={() => onChange(i)} hitSlop={6} accessibilityLabel={`${i} fishes`}>
            {fish}
          </Pressable>
        ) : (
          <View key={i}>{fish}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  fish: { position: 'absolute', left: 0, top: 0 },
  clip: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
});
