import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/theme';
import { Platform } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  mode: ThemeMode;
  isDark: boolean;
  colors: typeof Colors.dark;
  setMode: (mode: ThemeMode) => void;
}

const THEME_KEY = 'music_player_theme';

const ThemeContext = createContext<ThemeContextType>({
  mode: 'dark',
  isDark: true,
  colors: Colors.dark,
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('dark');

  useEffect(() => {
    // Restore saved theme
    (async () => {
      try {
        if (Platform.OS === 'web') {
          const saved = localStorage.getItem(THEME_KEY);
          if (saved) setModeState(saved as ThemeMode);
        } else {
          const { File, Paths } = await import('expo-file-system');
          const file = new File(Paths.document, THEME_KEY);
          if (file.exists) {
            const val = await file.text();
            if (val) setModeState(val as ThemeMode);
          }
        }
      } catch (_) {}
    })();
  }, []);

  const setMode = useCallback((newMode: ThemeMode) => {
    setModeState(newMode);
    (async () => {
      try {
        if (Platform.OS === 'web') {
          localStorage.setItem(THEME_KEY, newMode);
        } else {
          const { File, Paths } = await import('expo-file-system');
          const file = new File(Paths.document, THEME_KEY);
          file.write(newMode);
        }
      } catch (_) {}
    })();
  }, []);

  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
