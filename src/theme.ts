import { StyleSheet } from 'react-native';

export type ThemeName = 'light' | 'dark';

const dark = {
  bg: '#0B0F1A',
  card: '#141A2A',
  cardHi: '#1B2338',
  text: '#F1F5F9',
  muted: '#8B95A9',
  border: '#232C42',
  primary: '#7C5CFF',
  primarySoft: 'rgba(124,92,255,0.16)',
  accent: '#22D3EE',
  danger: '#F87171',
  dangerSoft: 'rgba(248,113,113,0.14)',
  good: '#34D399',
  goodSoft: 'rgba(52,211,153,0.14)',
  warn: '#FBBF24',
  onPrimary: '#FFFFFF',
  placeholder: '#56607A',
  tabBar: 'rgba(20,26,42,0.97)',
  toast: '#1E2540',
  highlightCard: '#17163A',
  barLoTop: '#3A4466',
  barLoBottom: '#262E48',
  barLoSide: '#1C233A',
  barLoLid: '#4A5578',
  shadow: '#000000',
  shadowOpacity: 0.5,
  statusBar: 'light' as 'light' | 'dark',
  keyboard: 'dark' as 'light' | 'dark',
};

export type Palette = typeof dark;

const light: Palette = {
  bg: '#F4F5FA',
  card: '#FFFFFF',
  cardHi: '#F1F2F8',
  text: '#0E1324',
  muted: '#6B7389',
  border: '#E5E7EF',
  primary: '#6246EA',
  primarySoft: 'rgba(98,70,234,0.09)',
  accent: '#0891B2',
  danger: '#DC2626',
  dangerSoft: 'rgba(220,38,38,0.08)',
  good: '#059669',
  goodSoft: 'rgba(5,150,105,0.10)',
  warn: '#D97706',
  onPrimary: '#FFFFFF',
  placeholder: '#A0A7B8',
  tabBar: 'rgba(255,255,255,0.98)',
  toast: '#0E1324',
  highlightCard: '#F5F3FF',
  barLoTop: '#DCDDF0',
  barLoBottom: '#C9CBE4',
  barLoSide: '#B4B7D6',
  barLoLid: '#ECEDF8',
  shadow: '#1E1B4B',
  shadowOpacity: 0.12,
  statusBar: 'dark',
  keyboard: 'light',
};

/** The live palette. Its values are swapped in place when the theme changes, and the app re-renders. */
export const colors: Palette = { ...dark };
let current: ThemeName = 'dark';

export function applyTheme(name: ThemeName) {
  current = name;
  Object.assign(colors, name === 'light' ? light : dark);
}
export const currentTheme = () => current;

/**
 * Like StyleSheet.create, but rebuilt for the current theme the first time it is read after a change.
 * Components keep writing `styles.card` exactly as before.
 */
type StylesIn = Parameters<typeof StyleSheet.create>[0];
export function themedStyles<S extends StylesIn>(factory: () => S & StylesIn): Readonly<S> {
  let cache: { name: ThemeName; styles: Readonly<S> } | null = null;
  const get = () => {
    if (!cache || cache.name !== current) cache = { name: current, styles: StyleSheet.create(factory()) };
    return cache.styles;
  };
  return new Proxy({} as Readonly<S>, { get: (_t, key) => (get() as any)[key] });
}

export const gradients = {
  hero: ['#7C5CFF', '#5B3FE0', '#2A1B7A'] as const,
  fab: ['#8B6BFF', '#5B3FE0'] as const,
};
export const radius = 18;

/** Darken (amt < 0) or lighten (amt > 0) a #RRGGBB colour. */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
