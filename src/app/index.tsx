import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAppStore } from '../store/AppStore';
import { APP_COLORS } from '../theme/genreThemes';

/** Decides where to start: register → genre question → swipe page. */
export default function Index() {
  const { ready, user, genres } = useAppStore();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: APP_COLORS.bg }}>
        <ActivityIndicator color={APP_COLORS.primary} />
      </View>
    );
  }
  if (!user) return <Redirect href="/register" />;
  if (!genres) return <Redirect href="/genres" />;
  return <Redirect href="/(tabs)" />;
}
