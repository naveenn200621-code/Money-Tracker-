export const colors = {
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
  warn: '#FBBF24',
  onPrimary: '#FFFFFF',
  placeholder: '#56607A',
};
export const gradients = {
  hero: ['#7C5CFF', '#5B3FE0', '#2A1B7A'] as const,
  fab: ['#9B7BFF', '#6D4BFF'] as const,
  accent: ['#22D3EE', '#7C5CFF'] as const,
};
export const radius = 18;

/** Darken (amt < 0) or lighten (amt > 0) a #RRGGBB colour. */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
