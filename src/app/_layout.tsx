// Per-weight imports, so only these six font files ship in the app.
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { startLogCollection } from '@/features/debug/logStore';
import { demo } from '@/features/demo';
import { colors } from '@/theme/theme';

SplashScreen.preventAutoHideAsync();
startLogCollection();

export default function RootLayout() {
  // Keys are the font family names used in theme.ts.
  const [loaded, error] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  // Gesture Handler needs a root view around the app, for the swipes in Play fetch.
  const app = (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.cream },
        }}
      >
        <Stack.Screen name="cleared" options={{ gestureEnabled: false }} />
        {/* No edge swipe back in fetch: it would fight the card swipes and drop the waiting feeds. */}
        <Stack.Screen name="fetch" options={{ gestureEnabled: false }} />
      </Stack>
    </GestureHandlerRootView>
  );

  // Only the browser demo has a frame (docs/DEMO.md). On the phone `demo` is null.
  const DemoFrame = demo?.Frame;
  return DemoFrame ? <DemoFrame>{app}</DemoFrame> : app;
}
