import * as React from 'react';
import { cn } from '@timmbr/utils';
import { nativeThemes } from '../theme/config';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface TimmbrNativeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const TimmbrNativeContext = React.createContext<TimmbrNativeContextValue>({
  mode: 'system',
  resolvedTheme: 'light',
  setMode: () => {},
  toggleTheme: () => {},
});

export const useTimmbrTheme = (): TimmbrNativeContextValue => {
  return React.useContext(TimmbrNativeContext);
};

export const useThemeMode = useTimmbrTheme;

export interface TimmbrNativeProviderProps {
  mode?: ThemeMode;
  defaultMode?: ThemeMode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function TimmbrNativeProvider({
  mode: controlledMode,
  defaultMode = 'system',
  children,
  className,
  style,
}: TimmbrNativeProviderProps) {
  const [uncontrolledMode, setUncontrolledMode] = React.useState<ThemeMode>(defaultMode);
  const currentMode = controlledMode ?? uncontrolledMode;

  const [domIsDark, setDomIsDark] = React.useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return (
        document.documentElement.classList.contains('dark') ||
        document.body.classList.contains('dark')
      );
    }
    return false;
  });

  const [systemIsDark, setSystemIsDark] = React.useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const updateTheme = () => {
      const isDark =
        document.documentElement.classList.contains('dark') ||
        document.body.classList.contains('dark');
      setDomIsDark(isDark);
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      setSystemIsDark(e.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }
  }, []);

  const resolvedTheme: ResolvedTheme = React.useMemo(() => {
    if (currentMode === 'dark') return 'dark';
    if (currentMode === 'light') return 'light';
    if (typeof document !== 'undefined') {
      return domIsDark ? 'dark' : 'light';
    }
    return systemIsDark ? 'dark' : 'light';
  }, [currentMode, domIsDark, systemIsDark]);

  const setMode = React.useCallback((newMode: ThemeMode) => {
    setUncontrolledMode(newMode);
  }, []);

  const toggleTheme = React.useCallback(() => {
    setUncontrolledMode((prev) => {
      const active =
        prev === 'system'
          ? typeof document !== 'undefined'
            ? domIsDark
              ? 'dark'
              : 'light'
            : systemIsDark
              ? 'dark'
              : 'light'
          : prev;
      return active === 'dark' ? 'light' : 'dark';
    });
  }, [domIsDark, systemIsDark]);

  const contextValue = React.useMemo<TimmbrNativeContextValue>(
    () => ({
      mode: currentMode,
      resolvedTheme,
      setMode,
      toggleTheme,
    }),
    [currentMode, resolvedTheme, setMode, toggleTheme],
  );

  return (
    <TimmbrNativeContext.Provider value={contextValue}>
      <div
        data-theme={resolvedTheme}
        data-mode={currentMode}
        className={cn(
          'timmbr-native-provider min-h-full w-full font-sans antialiased text-foreground bg-background',
          resolvedTheme === 'dark' ? 'dark' : '',
          className,
        )}
        style={{
          ...(nativeThemes[resolvedTheme] as React.CSSProperties),
          ...style,
        }}
      >
        {children}
      </div>
    </TimmbrNativeContext.Provider>
  );
}

export const GluestackUIProvider = TimmbrNativeProvider;
