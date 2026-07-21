import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '@/theme/tokens';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.green,
        tabBarInactiveTintColor: C.soft,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor: C.line,
          borderTopWidth: 1,
          height: 74,
          paddingBottom: 12,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontFamily: F.urduMed, fontSize: 14, lineHeight: 22 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'آج', tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size + 2} color={color} /> }}
      />
      <Tabs.Screen
        name="register"
        options={{ title: 'کھاتہ', tabBarIcon: ({ color, size }) => <Ionicons name="book" size={size + 2} color={color} /> }}
      />
      <Tabs.Screen
        name="search"
        options={{ title: 'تلاش', tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size + 2} color={color} /> }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: 'اور', tabBarIcon: ({ color, size }) => <Ionicons name="menu" size={size + 2} color={color} /> }}
      />
    </Tabs>
  );
}
