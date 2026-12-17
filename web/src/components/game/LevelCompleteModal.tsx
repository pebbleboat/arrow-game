import {useCallback, useEffect, useMemo, useState, type CSSProperties} from 'react';
import {colors} from '@theme/colors';
import {ShareIcon, StarIcon} from '../icons/Icons';
import {AppText, Card, PillButton} from '../ui';

const CONFETTI_COLORS = [
  colors.accent,
  colors.primary,
  colors.danger,
  colors.success,
  colors.text,
];

const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

const AnimatedStar = ({
  earned,
  index,
  isCenter,
}: {
  earned: boolean;
  index: number;
  isCenter: boolean;
}) => (
  <div
    style={{
      marginBottom: isCenter ? 12 : 2,
      opacity: 0,
      animation: `starPop 360ms cubic-bezier(0.22, 1, 0.36, 1) ${140 + index * 180}ms forwards`,
    }}>
    <StarIcon
      size={isCenter ? 60 : 48}
      color={earned ? colors.accent : colors.border}
      filled={earned}
    />
  </div>
);

type Props = {
  visible: boolean;
  titleLabel: string;
  stars: 1 | 2 | 3;
  elapsedMs: number;
  bestTimeMs?: number;
  coinsEarned: number;
  streakDays: number;
  primaryLabel?: string;
  onPrimary: () => void;
  onReplay: () => void;
  onShare: () => void;
  canDoubleDaily?: boolean;
  onDoubleDaily?: () => void;
};

const LevelCompleteModal = ({
  visible,
  titleLabel,
  stars,
  elapsedMs,
  bestTimeMs,
  coinsEarned,
  streakDays,
  primaryLabel = 'Next Level',
  onPrimary,
  onReplay,
  onShare,
  canDoubleDaily = false,
  onDoubleDaily,
}: Props) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [visible, titleLabel]);

  const handleSharePress = useCallback(async () => {
    onShare();
    const message = `Cleared ${titleLabel} in ${formatSeconds(elapsedMs)} with ${stars} star${stars === 1 ? '' : 's'} in Vectra!`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // Ignore clipboard errors in restricted iframe environments.
    }
  }, [elapsedMs, onShare, stars, titleLabel]);

  const confetti = useMemo(
    () =>
      Array.from({length: 14}, (_, i) => ({
        id: i,
        leftPct: ((i + 0.5) / 14) * 100,
        delay: (i % 5) * 90,
        duration: 1600 + (i % 4) * 260,
        size: 7 + (i % 3) * 3,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 10),
      })),
    [],
  );

  if (!visible) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
        backgroundColor: colors.bg,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        animation: 'fadeIn 200ms ease-out',
      }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}>
        {confetti.map(p => (
          <div
            key={p.id}
            style={
              {
                position: 'absolute',
                top: 0,
                left: `${p.leftPct}%`,
                width: p.size,
                height: p.size,
                borderRadius: p.size / 2,
                backgroundColor: p.color,
                opacity: 0,
                '--drift': `${p.drift}px`,
                animation: `confettiFall ${p.duration}ms ease-out ${p.delay}ms forwards`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div
        style={{
          width: '100%',
          maxWidth: 420,
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          position: 'relative',
          zIndex: 1,
        }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'center',
            marginBottom: 16,
            gap: 14,
          }}>
          <AnimatedStar earned={stars >= 1} index={0} isCenter={false} />
          <AnimatedStar earned={stars >= 2} index={1} isCenter />
          <AnimatedStar earned={stars >= 3} index={2} isCenter={false} />
        </div>

        <AppText variant="h1" color={colors.accent} style={{textAlign: 'center'}}>
          Level Complete!
        </AppText>
        <AppText
          variant="body"
          color={colors.textMuted}
          style={{marginTop: 4, marginBottom: 24}}>
          {titleLabel}
        </AppText>

        <Card
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '22px 20px',
          }}>
          <AppText variant="caption" color={colors.textMuted}>
            Time taken
          </AppText>
          <AppText
            variant="statHero"
            color={colors.primaryLight}
            style={{marginTop: 6}}>
            {formatSeconds(elapsedMs)}
          </AppText>
          <div
            style={{
              marginTop: 10,
              backgroundColor: colors.surfaceDeep,
              border: `1px solid ${colors.border}`,
              padding: '5px 14px',
              borderRadius: 14,
            }}>
            <AppText variant="captionBold" color={colors.text}>
              Best: {formatSeconds(bestTimeMs ?? elapsedMs)}
            </AppText>
          </div>
        </Card>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            width: '100%',
            gap: 12,
            marginTop: 12,
          }}>
          <Card
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '16px 12px',
            }}>
            <AppText variant="caption" color={colors.textMuted}>
              Coins
            </AppText>
            <AppText variant="h2" color={colors.accent} style={{marginTop: 4}}>
              +{coinsEarned}
            </AppText>
          </Card>

          <Card
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '16px 12px',
            }}>
            <AppText variant="caption" color={colors.textMuted}>
              Streak
            </AppText>
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                marginTop: 4,
              }}>
              <AppText variant="h2" color={colors.text}>
                {streakDays} {streakDays === 1 ? 'day' : 'days'}
              </AppText>
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: colors.success,
                }}
              />
            </div>
          </Card>
        </div>

        {canDoubleDaily && onDoubleDaily ? (
          <PillButton
            label="Watch ad · 2x daily coins"
            variant="outline"
            height={48}
            onPress={onDoubleDaily}
            style={{width: '100%', marginTop: 14}}
          />
        ) : null}

        <div
          style={{
            width: '100%',
            marginTop: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}>
          <PillButton
            label={primaryLabel}
            variant="accent"
            height={60}
            onPress={onPrimary}
          />
          <div style={{display: 'flex', flexDirection: 'row', gap: 12}}>
            <PillButton
              label="Play Again"
              variant="surface"
              height={52}
              onPress={onReplay}
              style={{flex: 1}}
            />
            <PillButton
              label={copied ? 'Copied!' : 'Copy Score'}
              variant="surface"
              height={52}
              icon={<ShareIcon size={17} color={colors.text} />}
              onPress={handleSharePress}
              style={{flex: 1}}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LevelCompleteModal;
