import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { StoreProvider, useStore } from '@/state/store';
import { usePalette } from '@/theme';

SplashScreen.preventAutoHideAsync();

function Root() {
  const { ready } = useStore();
  const p = usePalette();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: p.background } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="add-item"
        options={{ presentation: 'modal', title: 'Yeni parça', headerTintColor: p.accent }}
      />
      <Stack.Screen
        name="looks"
        options={{ presentation: 'modal', title: 'Kombinlerim', headerTintColor: p.accent }}
      />
      <Stack.Screen
        name="edit-item"
        options={{ presentation: 'modal', title: 'Parçayı düzenle', headerTintColor: p.accent }}
      />
      <Stack.Screen
        name="try-on"
        options={{ presentation: 'formSheet', sheetAllowedDetents: [0.92], sheetGrabberVisible: true, title: 'Mankende dene', headerTintColor: p.accent }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <StoreProvider>
          <Root />
        </StoreProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
