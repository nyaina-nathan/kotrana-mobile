import {
  ChakraPetch_400Regular,
  ChakraPetch_500Medium,
  ChakraPetch_600SemiBold,
  ChakraPetch_700Bold,
} from "@expo-google-fonts/chakra-petch";
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
} from "@expo-google-fonts/jetbrains-mono";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BootScreen } from "@/components/boot-screen";
import { AuthProvider, useAuth } from "@/features/auth/auth-provider";
import { WeightUnitProvider } from "@/features/preferences/weight-unit-provider";
import { ThemeProvider, useTheme } from "@/theme/theme-provider";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { ready: themeReady, palette } = useTheme();
  const { status, bootstrapError, bootstrap } = useAuth();
  const ready = fontsReady && themeReady;

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  if (status === "loading" || status === "error") {
    return (
      <BootScreen
        error={status === "error" ? bootstrapError : null}
        onRetry={() => void bootstrap()}
      />
    );
  }

  const authenticated = status === "authenticated";

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.bg },
        animation: "fade",
      }}
    >
      <Stack.Protected guard={!authenticated}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={authenticated}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ChakraPetch_400Regular,
    ChakraPetch_500Medium,
    ChakraPetch_600SemiBold,
    ChakraPetch_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  });

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <WeightUnitProvider>
          <AuthProvider>
            <RootNavigator fontsReady={fontsLoaded || Boolean(fontError)} />
          </AuthProvider>
        </WeightUnitProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
