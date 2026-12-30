import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, Text } from 'react-native';
import { useAppStore } from '../../store/AppStore';
import { APP_COLORS } from '../../theme/genreThemes';

export default function TabsLayout() {
  const { saved } = useAppStore();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: APP_COLORS.text,
        tabBarInactiveTintColor: APP_COLORS.faint,
        tabBarLabelStyle: { fontWeight: '600', fontSize: 11 },
        tabBarStyle: {
          backgroundColor: Platform.OS === 'android' ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.6)',
          borderTopColor: 'rgba(0,0,0,0.05)',
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === 'android' ? null : (
            <BlurView intensity={50} tint="light" style={StyleSheet.absoluteFill} />
          ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Discover',
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.4 }}>✨</Text>,
        }}
      />
      <Tabs.Screen
        name="list"
        options={{
          title: 'My list',
          tabBarBadge: saved.length || undefined,
          tabBarBadgeStyle: { backgroundColor: APP_COLORS.primary, fontSize: 10 },
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.4 }}>📚</Text>,
        }}
      />
    </Tabs>
  );
}
