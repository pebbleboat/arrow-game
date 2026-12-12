export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 12,
  md: 16,
  card: 24,
  cardLg: 28,
  pill: (height: number) => Math.round(height / 2),
} as const;

export const MIN_TOUCH_TARGET = 48;
