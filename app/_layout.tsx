// app/_layout.tsx
import { useColorScheme } from '@/hooks/use-color-scheme'; // Import your useColorScheme hook
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

export default function RootLayout() {
  const colorScheme = useColorScheme(); // Get the current color scheme

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        {/* Tabs layout (e.g. index.tsx inside (tabs)) */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

        {/* Standalone screens */}
        <Stack.Screen name="menu" />
        <Stack.Screen name="register" />

        {/* Optional: 404 fallback */}
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
