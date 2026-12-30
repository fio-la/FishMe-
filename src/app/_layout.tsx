import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppStoreProvider } from '../store/AppStore';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppStoreProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="register" />
          <Stack.Screen name="genres" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="rate/[id]" options={{ presentation: 'modal' }} />
        </Stack>
      </AppStoreProvider>
    </GestureHandlerRootView>
  );
}
