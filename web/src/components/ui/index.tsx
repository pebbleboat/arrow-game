import {memo, useEffect, useState, type CSSProperties, type ReactNode} from 'react';
import {LIVES_CONFIG} from '@config/game';
import {formatLifeCountdown, msUntilNextLife} from '@shared-services/lives';
import {colors} from '@theme/colors';
import {MIN_TOUCH_TARGET, radii} from '@theme/spacing';
import {typography} from '@theme/typography';
import {useAppActions} from '../../context/AppContext';
import {HeartIcon} from '../icons/Icons';

export type TextVariant = keyof typeof typography;

export const AppText = ({
  variant = 'body',
  color = colors.text,
  style,
  children,
  className,
}: {
  variant?: TextVariant;
  color?: string;
  style?: CSSProperties;
  children: ReactNode;
  className?: string;
}) => {
  const t = typography[variant];
  return (
    <span
      className={className}
      style={{
        fontFamily: `'${t.fontFamily}', system-ui, sans-serif`,
        fontSize: t.fontSize,
        lineHeight: `${t.lineHeight}px`,
        color,
        display: 'inline-block',
        ...style,
      }}>
      {children}
    </span>
  );
};

export const Card = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) => (
  <div
    style={{
      backgroundColor: colors.surface,
      borderRadius: radii.card,
      border: `1px solid ${colors.border}`,
      padding: 20,
      ...style,
    }}>
    {children}
  </div>
);

type ButtonVariant = 'accent' | 'primary' | 'surface' | 'outline' | 'ghost' | 'danger';

export const PillButton = ({
  label,
  onPress,
  variant = 'accent',
  height = 56,
  disabled = false,
  icon,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  height?: number;
  disabled?: boolean;
  icon?: ReactNode;
  style?: CSSProperties;
  accessibilityLabel?: string;
}) => {
  const safeHeight = Math.max(height, MIN_TOUCH_TARGET);
  const bg =
    variant === 'accent'
      ? colors.accent
      : variant === 'danger'
        ? colors.danger
        : variant === 'primary'
          ? colors.primary
          : variant === 'surface'
            ? colors.surface
            : 'transparent';
  const borderColor =
    variant === 'outline' || variant === 'surface'
      ? colors.border
      : 'transparent';
  const textColor =
    variant === 'accent' || variant === 'danger'
      ? colors.accentText
      : variant === 'ghost'
        ? colors.textMuted
        : colors.text;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPress}
      aria-label={accessibilityLabel ?? label}
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 24px',
        width: '100%',
        height: safeHeight,
        borderRadius: radii.pill(safeHeight),
        backgroundColor: bg,
        border:
          variant === 'outline' || variant === 'surface'
            ? `1.5px solid ${borderColor}`
            : 'none',
        opacity: disabled ? 0.45 : 1,
        transition: 'transform 100ms ease, opacity 150ms ease',
        ...style,
      }}>
      {icon ? (
        <span style={{marginRight: 8, display: 'inline-flex'}}>{icon}</span>
      ) : null}
      <AppText
        variant={safeHeight >= 54 ? 'button' : 'buttonSmall'}
        color={textColor}>
        {label}
      </AppText>
    </button>
  );
};

export const LivesPill = memo(
  ({
    lives,
    livesUpdatedAt,
    onPress,
  }: {
    lives: number;
    livesUpdatedAt: number | null;
    onPress?: () => void;
  }) => {
    const {refreshLives} = useAppActions();
    const isFull = lives >= LIVES_CONFIG.maxLives;
    const [msLeft, setMsLeft] = useState(() =>
      isFull ? 0 : msUntilNextLife({lives, livesUpdatedAt}, Date.now()),
    );

    useEffect(() => {
      if (isFull) {
        setMsLeft(0);
        return;
      }
      const update = () => {
        const remaining = msUntilNextLife({lives, livesUpdatedAt}, Date.now());
        setMsLeft(remaining);
        if (remaining === 0) {
          refreshLives();
        }
      };
      update();
      const id = setInterval(update, 1000);
      return () => clearInterval(id);
    }, [isFull, lives, livesUpdatedAt, refreshLives]);

    const label = isFull
      ? `${lives}/${LIVES_CONFIG.maxLives}`
      : `${lives}/${LIVES_CONFIG.maxLives} · ${formatLifeCountdown(msLeft)}`;

    return (
      <button
        type="button"
        disabled={!onPress}
        onClick={onPress}
        aria-label={`Lives ${lives} of ${LIVES_CONFIG.maxLives}`}
        style={{
          display: 'inline-flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          backgroundColor: colors.surface,
          padding: '8px 11px',
          minHeight: 40,
          borderRadius: radii.pill(40),
        }}>
        <HeartIcon size={16} color={colors.danger} filled />
        <AppText variant="captionBold" color={colors.text}>
          {label}
        </AppText>
      </button>
    );
  },
);

export type ThemedDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  icon?: ReactNode;
  iconBgColor?: string;
  primaryLabel: string;
  primaryVariant?: ButtonVariant;
  onPrimary: () => void;
  secondaryLabel?: string;
  secondaryVariant?: ButtonVariant;
  onSecondary?: () => void;
  onDismiss?: () => void;
};

export const ThemedDialog = ({
  visible,
  title,
  message,
  icon,
  iconBgColor = colors.surfaceDeep,
  primaryLabel,
  primaryVariant = 'accent',
  onPrimary,
  secondaryLabel,
  secondaryVariant = 'outline',
  onSecondary,
  onDismiss,
}: ThemedDialogProps) => {
  const handleClose = onDismiss ?? onSecondary ?? onPrimary;

  useEffect(() => {
    if (!visible) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose, visible]);

  if (!visible) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '0 24px',
      }}>
      <div
        onClick={handleClose}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: colors.overlay,
          animation: 'fadeIn 180ms ease-out',
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 360,
          backgroundColor: colors.surface,
          borderRadius: radii.cardLg,
          border: `1px solid ${colors.border}`,
          padding: '26px 24px 22px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          animation: 'dialogPop 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}>
        {icon ? (
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: iconBgColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}>
            {icon}
          </div>
        ) : null}

        <AppText variant="h2" color={colors.text} style={{textAlign: 'center'}}>
          {title}
        </AppText>
        <AppText
          variant="body"
          color={colors.textMuted}
          style={{
            textAlign: 'center',
            marginTop: 8,
            marginBottom: 22,
          }}>
          {message}
        </AppText>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: 10,
            width: '100%',
          }}>
          {secondaryLabel ? (
            <PillButton
              label={secondaryLabel}
              variant={secondaryVariant}
              height={50}
              onPress={onSecondary ?? handleClose}
              style={{flex: 1, padding: '0 14px'}}
            />
          ) : null}
          <PillButton
            label={primaryLabel}
            variant={primaryVariant}
            height={50}
            onPress={onPrimary}
            style={{flex: 1, padding: '0 14px'}}
          />
        </div>
      </div>
    </div>
  );
};
