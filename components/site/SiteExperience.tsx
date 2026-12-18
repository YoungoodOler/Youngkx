'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { writeStoredValue } from '@/lib/browser-storage';

type Theme = 'dark' | 'light';

type SiteExperienceValue = {
  theme: Theme;
  toggleTheme: () => void;
};

const SiteExperienceContext = createContext<SiteExperienceValue | null>(null);

function resolveInitialTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function useSiteExperience() {
  const value = useContext(SiteExperienceContext);
  if (!value) throw new Error('useSiteExperience must be used inside SiteExperience');
  return value;
}

export default function SiteExperience({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark');
  const fadeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setTheme(resolveInitialTheme());
    return () => {
      window.clearTimeout(fadeTimer.current);
      document.documentElement.classList.remove('theme-fading');
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    const next = resolveInitialTheme() === 'dark' ? 'light' : 'dark';
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.clearTimeout(fadeTimer.current);
    root.classList.toggle('theme-fading', animate);
    if (animate) {
      // Register the old colors with the transition before changing the palette.
      void window.getComputedStyle(document.body).backgroundColor;
      fadeTimer.current = window.setTimeout(() => root.classList.remove('theme-fading'), 270);
    }
    root.dataset.theme = next;
    setTheme(next);
    writeStoredValue('localStorage', 'youngkx-theme', next);
  }, []);

  return (
    <SiteExperienceContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </SiteExperienceContext.Provider>
  );
}
