import React from 'react';
import Svg, {Circle, Path, Rect} from 'react-native-svg';
import {colors} from '../../theme';

type IconProps = {
  size?: number;
  color?: string;
};

export const ArrowLogoIcon = ({
  size = 28,
  color = colors.accent,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5.2 20.5V13.8H15.6V8.6"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M15.6 2.5L10.9 8.6H20.3Z"
      fill={color}
      stroke={color}
      strokeWidth={1.4}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </Svg>
);

export const FlameIcon = ({size = 20, color = colors.accent}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12.6 2.3C12.2 5.4 9.7 7.3 8.4 9.7C7.3 11.7 7.1 14 8.2 16C7.1 15.2 6.5 14.1 6.4 12.7C4.8 14.2 4 16.3 4.4 18.5C4.9 21 7.2 22.7 12 22.7C16.8 22.7 19.6 19.8 19.6 15.5C19.6 11.4 16.5 7.5 12.6 2.3Z"
      fill={color}
    />
  </Svg>
);

export const CoinIcon = ({size = 20, color = colors.accent}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={9.5} fill={color} />
    <Path
      d="M12 8V16M8 12H16"
      stroke={colors.accentText}
      strokeWidth={2.4}
      strokeLinecap="round"
    />
  </Svg>
);

export const StarIcon = ({
  size = 24,
  color = colors.accent,
  filled = true,
}: IconProps & {filled?: boolean}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </Svg>
);

export const HeartIcon = ({
  size = 20,
  color = colors.danger,
  filled = true,
}: IconProps & {filled?: boolean}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 21.1L10.55 19.78C5.4 15.11 2 12.03 2 8.25C2 5.17 4.42 2.75 7.5 2.75C9.24 2.75 10.91 3.56 12 4.84C13.09 3.56 14.76 2.75 16.5 2.75C19.58 2.75 22 5.17 22 8.25C22 12.03 18.6 15.11 13.45 19.79L12 21.1Z"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
  </Svg>
);

export const GiftIcon = ({size = 28, color = colors.accent}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x={3}
      y={8}
      width={18}
      height={4}
      rx={1.5}
      stroke={color}
      strokeWidth={2}
    />
    <Path
      d="M5 12V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V12M12 8V21"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
    <Path
      d="M12 8C12 5.8 9.8 4 8 4C6.8 4 6 4.9 6 6C6 7.1 7.2 8 9 8H12ZM12 8C12 5.8 14.2 4 16 4C17.2 4 18 4.9 18 6C18 7.1 16.8 8 15 8H12Z"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </Svg>
);

export const CheckIcon = ({size = 18, color = colors.accentText}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 12.5L9.8 17.3L19 7.5"
      stroke={color}
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ChevronLeftIcon = ({size = 22, color = colors.text}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 5L8 12L15 19"
      stroke={color}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const HintIcon = ({size = 18, color = colors.accent}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3L13.9 7.6L18.5 9.5L13.9 11.4L12 16L10.1 11.4L5.5 9.5L10.1 7.6L12 3Z"
      fill={color}
    />
    <Path
      d="M18.2 14.5L19 16.5L21 17.3L19 18.1L18.2 20.1L17.4 18.1L15.4 17.3L17.4 16.5L18.2 14.5Z"
      fill={color}
    />
  </Svg>
);

export const RestartIcon = ({size = 18, color = colors.text}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4.5 12A7.5 7.5 0 1 0 12 4.5A7.5 7.5 0 0 0 6.5 6.8L4.5 8.8"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M4.5 4.5V8.8H8.8"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ShareIcon = ({size = 18, color = colors.text}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={18} cy={5.5} r={2.5} stroke={color} strokeWidth={2} />
    <Circle cx={6} cy={12} r={2.5} stroke={color} strokeWidth={2} />
    <Circle cx={18} cy={18.5} r={2.5} stroke={color} strokeWidth={2} />
    <Path
      d="M8.3 10.8L15.7 6.7M8.3 13.2L15.7 17.3"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

export const HomeIcon = ({size = 22, color = colors.textMuted}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3.5 10.5L12 3.5L20.5 10.5V19.5C20.5 20.3 19.8 21 19 21H5C4.2 21 3.5 20.3 3.5 19.5V10.5Z"
      stroke={color}
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <Path
      d="M9.5 21V14.5H14.5V21"
      stroke={color}
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
  </Svg>
);

export const LevelsIcon = ({size = 22, color = colors.textMuted}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x={3.5}
      y={3.5}
      width={7}
      height={7}
      rx={2}
      stroke={color}
      strokeWidth={2.1}
    />
    <Rect
      x={13.5}
      y={3.5}
      width={7}
      height={7}
      rx={2}
      stroke={color}
      strokeWidth={2.1}
    />
    <Rect
      x={3.5}
      y={13.5}
      width={7}
      height={7}
      rx={2}
      stroke={color}
      strokeWidth={2.1}
    />
    <Rect
      x={13.5}
      y={13.5}
      width={7}
      height={7}
      rx={2}
      stroke={color}
      strokeWidth={2.1}
    />
  </Svg>
);

export const StatsIcon = ({size = 22, color = colors.textMuted}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 19V13M12 19V5M19 19V9"
      stroke={color}
      strokeWidth={2.5}
      strokeLinecap="round"
    />
  </Svg>
);

export const SettingsIcon = ({
  size = 22,
  color = colors.textMuted,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={3.2} stroke={color} strokeWidth={2.1} />
    <Path
      d="M12 3V5.2M12 18.8V21M4.2 7.5L6.1 8.6M17.9 15.4L19.8 16.5M3 12H5.2M18.8 12H21M4.2 16.5L6.1 15.4M17.9 8.6L19.8 7.5"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
    />
  </Svg>
);

export const SoundIcon = ({size = 20, color = colors.text}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 10H9L14 5.5V18.5L9 14H5V10Z"
      stroke={color}
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <Path
      d="M17.5 8.5C18.8 9.8 18.8 14.2 17.5 15.5"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
    />
  </Svg>
);

export const HapticIcon = ({size = 20, color = colors.text}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x={8}
      y={4}
      width={8}
      height={16}
      rx={2}
      stroke={color}
      strokeWidth={2.1}
    />
    <Path
      d="M4.5 8.5V15.5M19.5 8.5V15.5"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
    />
  </Svg>
);

export const BellIcon = ({size = 20, color = colors.text}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6.5 16.5V10.5C6.5 7.4 8.9 5 12 5C15.1 5 17.5 7.4 17.5 10.5V16.5L19.5 18.5H4.5L6.5 16.5Z"
      stroke={color}
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <Path
      d="M10 20.5C10.5 21.3 11.2 21.7 12 21.7C12.8 21.7 13.5 21.3 14 20.5"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
    />
  </Svg>
);

export const ShieldIcon = ({size = 20, color = colors.accent}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3L4.5 6.2V11.8C4.5 16.7 7.7 20.6 12 22C16.3 20.6 19.5 16.7 19.5 11.8V6.2L12 3Z"
      stroke={color}
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <Path
      d="M9 12.2L11.2 14.4L15.2 10"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const LockIcon = ({
  size = 18,
  color = colors.lockedText,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x={5}
      y={11}
      width={14}
      height={10}
      rx={2.5}
      stroke={color}
      strokeWidth={2}
    />
    <Path
      d="M8 11V8C8 5.8 9.8 4 12 4C14.2 4 16 5.8 16 8V11"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

export const AlertIcon = ({
  size = 28,
  color = colors.danger,
}: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx={12} cy={12} r={9.5} stroke={color} strokeWidth={2.2} />
    <Path
      d="M12 7.5V13"
      stroke={color}
      strokeWidth={2.4}
      strokeLinecap="round"
    />
    <Circle cx={12} cy={16.5} r={1.3} fill={color} />
  </Svg>
);
