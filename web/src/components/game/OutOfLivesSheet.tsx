import {useEffect, useState} from 'react';
import {LIVES_CONFIG} from '@config/game';
import {formatLifeCountdown, msUntilNextLife} from '@shared-services/lives';
import {colors} from '@theme/colors';
import {radii} from '@theme/spacing';
import {useAppActions, useAppState} from '../../context/AppContext';
import {adService} from '../../services/adService';
import {analytics} from '../../services/analytics';
import {HeartIcon} from '../icons/Icons';
import {AppText, PillButton} from '../ui';

type Props = {
  visible: boolean;
  mode: 'lives' | 'dailyLocked';
  onClose: () => void;
  onUnlocked?: () => void;
};

const OutOfLivesSheet = ({visible, mode, onClose, onUnlocked}: Props) => {
  const {state} = useAppState();
  const {
    grantLives,
    spendCoinsForLivesRefill,
    unlockDailyAttempt,
    refreshLives,
  } = useAppActions();

  const [rewardedReady, setRewardedReady] = useState(() =>
    adService.isRewardedReady(),
  );
  const [msLeft, setMsLeft] = useState(() =>
    msUntilNextLife(
      {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
      Date.now(),
    ),
  );

  useEffect(() => adService.subscribeRewardedReady(setRewardedReady), []);

  useEffect(() => {
    if (!visible || mode !== 'lives' || state.lives >= LIVES_CONFIG.maxLives) {
      return;
    }
    const tick = () => {
      const remaining = msUntilNextLife(
        {lives: state.lives, livesUpdatedAt: state.livesUpdatedAt},
        Date.now(),
      );
      setMsLeft(remaining);
      if (remaining === 0) {
        refreshLives();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [mode, refreshLives, state.lives, state.livesUpdatedAt, visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, visible]);

  if (!visible) {
    return null;
  }

  const isDailyLocked = mode === 'dailyLocked';
  const canAffordRefill = state.coins >= LIVES_CONFIG.refillCostCoins;
  const isFullLives = state.lives >= LIVES_CONFIG.maxLives;

  const handleWatchAd = async () => {
    analytics.log('revive_ad_shown', {source: mode});
    const rewardId = isDailyLocked
      ? 'unlock-daily-attempt'
      : 'refill-global-lives';
    await adService.showRewarded(rewardId, () => {
      analytics.log('revive_ad_completed', {source: mode});
      if (isDailyLocked) {
        unlockDailyAttempt();
      } else {
        grantLives(LIVES_CONFIG.adRewardLives);
      }
      onClose();
      onUnlocked?.();
    });
  };

  const handleCoinRefill = () => {
    if (spendCoinsForLivesRefill()) {
      onClose();
      onUnlocked?.();
    }
  };

  const subtitle = isDailyLocked
    ? "You used all 3 attempts on today's puzzle. Watch a short ad to unlock another try."
    : isFullLives
      ? `You have ${state.lives}/${LIVES_CONFIG.maxLives} lives ready to play.`
      : `You have ${state.lives}/${LIVES_CONFIG.maxLives} lives. Next life in ${formatLifeCountdown(msLeft)}.`;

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
        onClick={onClose}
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
          <HeartIcon size={54} color={colors.danger} filled={isFullLives} />
        </div>

        <AppText variant="h1" color={colors.text} style={{textAlign: 'center'}}>
          {isDailyLocked
            ? 'Daily attempt lost'
            : state.lives === 0
              ? 'Out of lives'
              : 'Refill lives'}
        </AppText>
        <AppText
          variant="body"
          color={colors.textMuted}
          style={{textAlign: 'center', marginTop: 8, marginBottom: 20}}>
          {subtitle}
        </AppText>

        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}>
          {(!isFullLives || isDailyLocked) && rewardedReady ? (
            <PillButton
              label={
                isDailyLocked
                  ? 'Watch a short ad · unlock daily'
                  : `Watch a short ad · +${LIVES_CONFIG.adRewardLives} lives`
              }
              variant="accent"
              height={60}
              onPress={handleWatchAd}
            />
          ) : null}

          {!isDailyLocked && !isFullLives ? (
            <PillButton
              label={`Use ${LIVES_CONFIG.refillCostCoins} coins · full 5/5 refill`}
              variant={rewardedReady ? 'outline' : 'accent'}
              height={56}
              disabled={!canAffordRefill}
              onPress={handleCoinRefill}
            />
          ) : null}

          <button
            type="button"
            onClick={onClose}
            style={{
              minHeight: 48,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <AppText variant="buttonSmall" color={colors.textMuted}>
              Close
            </AppText>
          </button>
        </div>
      </div>
    </div>
  );
};

export default OutOfLivesSheet;
