import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { SpaceMono_400Regular } from "@expo-google-fonts/space-mono";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { PaperProvider } from "react-native-paper";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/useColorScheme";
import { AuthProvider } from "@/providers/AuthProvider";
import { FirebaseProvider } from "@/providers/FirebaseProvider";

// Keep splash visible until fonts/assets are loaded
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: SpaceMono_400Regular,
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <FirebaseProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </FirebaseProvider>
  );
}

const RootLayoutNav = () => {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider
      value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
    >
      <PaperProvider>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />

        {/* Shown after login */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

        {/* Initial landing page */}
        <Stack.Screen name="landing" options={{ headerShown: false }} />

        {/* Onboarding (after first register, before home) */}
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />

        {/* Opened from landing */}
        <Stack.Screen name="login" options={{ presentation: "modal" }} />
        <Stack.Screen name="register" options={{ presentation: "modal" }} />

        {/* Opened from header icon in (tabs)/_layout.tsx */}
        <Stack.Screen name="modal" options={{ presentation: "modal" }} />
      </Stack>
      </PaperProvider>
    </ThemeProvider>
  );
};
