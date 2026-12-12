export const colors = {
  bg: '#141A2E',
  surface: '#222B47',
  surfaceDeep: '#1B2340',
  border: '#3A4670',
  text: '#F4F1EA',
  textMuted: '#A9B2CE',
  arrows: '#F4F1EA',
  accent: '#FFB62E',
  accentText: '#141A2E',
  primary: '#6B7FD7',
  primaryLight: '#8FA0F0',
  danger: '#FF6B6B',
  lockedText: '#8A94B3',
  success: '#34D399',
  overlay: 'rgba(10, 14, 26, 0.76)',
  gridDot: '#2B365A',
} as const;

export type ThemeColors = typeof colors;
