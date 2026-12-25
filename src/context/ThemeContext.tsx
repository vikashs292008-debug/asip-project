import React, { createContext, useContext, useEffect, useState } from 'react';
import { demoStore } from '../services/demoStore';

export type Theme = 'light' | 'dark' | 'animated';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme | 'system') => void;
  isDark: boolean;
  isAnimated: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function normalizeTheme(raw: string | null | undefined): Theme {
  if (raw === 'light' || raw === 'dark' || raw === 'animated') return raw;
  return 'animated';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof localStorage === 'undefined') return 'animated';
    return normalizeTheme(localStorage.getItem('alumniconnect_theme'));
  });

  const isDark = theme !== 'light';
  const isAnimated = theme === 'animated';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;

    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [isDark, theme]);

  const setTheme = (newTheme: Theme | 'system') => {
    const normalized = normalizeTheme(newTheme);
    setThemeState(normalized);
    try {
      localStorage.setItem('alumniconnect_theme', normalized);
    } catch {
      // ignore storage errors
    }
    const uid =
      typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('alumniconnect_active_user') : null;
    if (uid) {
      demoStore.saveUserPreferences(uid, { theme: normalized === 'light' ? 'light' : 'dark' });
    }
  };

  const toggleTheme = () => {
    const order: Theme[] = ['light', 'dark', 'animated'];
    const idx = order.indexOf(theme);
    setTheme(order[(idx + 1) % order.length]);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, isDark, isAnimated, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
