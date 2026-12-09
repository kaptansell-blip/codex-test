import { Stack } from 'expo-router';

import { usePalette } from '@/theme';

export default function Layout() {
  const p = usePalette();
  return (
    <Stack
      screenOptions={{
        headerLargeTitle: true,
        headerTransparent: true,
        headerBlurEffect: 'systemChromeMaterial',
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerTintColor: p.accent,
        headerTitleStyle: { color: p.text },
        headerLargeTitleStyle: { color: p.text },
        contentStyle: { backgroundColor: p.background },
      }}>
      <Stack.Screen name="index" options={{ title: 'Bu hafta' }} />
    </Stack>
  );
}
