import { useEffect } from 'react';
import { saveStoredTheme } from '../utils/storage';

/**
 * VIGITAG uses a permanent high-precision light-mode aesthetic.
 * Clears any legacy dark class or stored preference on mount.
 */
export function useTheme() {
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    saveStoredTheme('light');
  }, []);

  return {
    theme: 'light' as const,
    setTheme: () => undefined,
    toggleTheme: () => undefined,
  };
}
