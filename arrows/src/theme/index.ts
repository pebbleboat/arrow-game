import {colors} from './colors';
import {MIN_TOUCH_TARGET, radii, spacing} from './spacing';
import {fonts, MAX_FONT_SCALE, typography} from './typography';

export {colors, fonts, MAX_FONT_SCALE, MIN_TOUCH_TARGET, radii, spacing, typography};

export const theme = {
  colors,
  fonts,
  typography,
  spacing,
  radii,
  minTouchTarget: MIN_TOUCH_TARGET,
} as const;
