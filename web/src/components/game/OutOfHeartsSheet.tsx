import {useEffect, useState} from 'react';
import {LIVES_CONFIG} from '@config/game';
import {formatLifeCountdown, msUntilNextLife} from '@shared-services/lives';
import {colors} from '@theme/colors';
import {radii} from '@theme/spacing';
import {HeartIcon} from '../icons/Icons';
import {AppText, PillButton} from '../ui';

type Props = {
  visible: boolean;
  isDaily: boolean;
  remainingArrows: number;
  levelLabel: string;
  globalLives: number;
  livesUpdatedAt: number | null;
  rewardedReady: boolean;
  coins: number;
  onWatchAdRevive: () => void;
  onSpendCoinsRevive: () => void;
  onRestartOrExit: () => void;
};

const OutOfHeartsSheet = ({
  visible,
  isDaily,
  remainingArrows,
  levelLabel,
  globalLives,
  livesUpdatedAt,
  rewardedReady,
  coins,
  onWatchAdRevive,
  onSpendCoinsRevive,
  onRestartOrExit,
}: Props) => {
  const [msLeft, setMsLeft] = useState(() =>
    msUntilNextLife({lives: globalLives, livesUpdatedAt}, Date.now()),
  );

  useEffect(() => {
    if (!visible || isDaily || globalLives >= LIVES_CONFIG.maxLives) {
      return;
    }
    const tick = () =>
      setMsLeft(
        msUntilNextLife({lives: globalLives, livesUpdatedAt}, Date.now()),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [globalLives, isDaily, livesUpdatedAt, visible]);

  if (!visible) {
    return null;
  }

  const canAffordRevive = coins >= LIVES_CONFIG.refillCostCoins;
  const canRestartLevel = !isDaily && globalLives > 0;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        alignItems: 'center',
      }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: colors.overlay,
          animation: 'fadeIn 200ms ease-out',
        }}
      />
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 520,
          backgroundColor: colors.surface,
          borderTopLeftRadius: radii.cardLg,
          borderTopRightRadius: radii.cardLg,
          borderTop: `1px solid ${colors.border}`,
          padding: '28px 24px 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          animation: 'sheetSlideUp 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}>
        <div style={{marginBottom: 14}}>
          <HeartIcon size={54} color={colors.danger} filled={false} />
        </div>

        <AppText variant="h1" color={colors.text} style={{textAlign: 'center'}}>
          {isDaily ? 'Daily attempt lost' : 'Out of hearts'}
        </AppText>
        <AppText
          variant="body"
          color={colors.textMuted}
          style={{textAlign: 'center', marginTop: 8, marginBottom: 18}}>
          {isDaily
            ? `You used all 3 attempts (${remainingArrows} ${remainingArrows === 1 ? 'arrow' : 'arrows'} left).`
            : `You were close. ${remainingArrows} ${remainingArrows === 1 ? 'arrow' : 'arrows'} left on ${levelLabel}.`}
        </AppText>

        {!isDaily ? (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              backgroundColor: colors.surfaceDeep,
              padding: '6px 14px',
              borderRadius: 16,
              marginBottom: 18,
            }}>
            <HeartIcon size={14} color={colors.danger} filled />
            <AppText variant="captionBold" color={colors.text}>
              {globalLives > 0
                ? `${globalLives}/${LIVES_CONFIG.maxLives} global lives left`
                : `0/${LIVES_CONFIG.maxLives} lives · Next in ${formatLifeCountdown(msLeft)}`}
            </AppText>
          </div>
        ) : null}

        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}>
          {rewardedReady ? (
            <PillButton
              label={
                isDaily
                  ? 'Watch a short ad · continue'
                  : `Watch a short ad · +${LIVES_CONFIG.adRewardLives} lives & continue`
              }
              variant="accent"
              height={60}
              onPress={onWatchAdRevive}
            />
          ) : null}

          {!isDaily ? (
            <PillButton
              label={`Use ${LIVES_CONFIG.refillCostCoins} coins · refill 5/5 & continue`}
              variant={rewardedReady ? 'outline' : 'accent'}
              height={56}
              disabled={!canAffordRevive}
              onPress={onSpendCoinsRevive}
            />
          ) : null}

          <button
            type="button"
            onClick={onRestartOrExit}
            style={{
              minHeight: 48,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <AppText variant="buttonSmall" color={colors.textMuted}>
              {canRestartLevel
                ? 'Restart level'
                : isDaily
                  ? 'Leave daily'
                  : 'Back to Home'}
            </AppText>
          </button>
        </div>
      </div>
    </div>
  );
};

export default OutOfHeartsSheet;
