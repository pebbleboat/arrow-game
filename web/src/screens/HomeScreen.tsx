import {memo, useEffect, useState} from 'react';
import {LIVES_CONFIG} from '@config/game';
import {
  formatCountdown,
  formatLocalDateKey,
  msUntilNextLocalMidnight,
} from '@shared-services/daily';
import {colors} from '@theme/colors';
import {radii} from '@theme/spacing';
import OutOfLivesSheet from '../components/game/OutOfLivesSheet';
import {ArrowLogoIcon, CoinIcon, FlameIcon} from '../components/icons/Icons';
import {AppText, Card, LivesPill, PillButton} from '../components/ui';
import {useAppState} from '../context/AppContext';
import type {NavActions} from '../navigation/types';

const DailyCountdown = memo(({completedToday}: {completedToday: boolean}) => {
  const [msLeft, setMsLeft] = useState(() => msUntilNextLocalMidnight());

  useEffect(() => {
    const id = setInterval(() => {
      setMsLeft(msUntilNextLocalMidnight());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <AppText variant="caption" color={colors.textMuted}>
      {completedToday
        ? `Next puzzle in ${formatCountdown(msLeft)}`
        : `New one in ${formatCountdown(msLeft)}`}
    </AppText>
  );
});

const DecorativeArrows = memo(() => (
  <div
    style={{
      position: 'absolute',
      top: 72,
      left: 0,
      right: 0,
      pointerEvents: 'none',
    }}>
    <svg
      width="100%"
      height={200}
      viewBox="0 0 360 200"
      fill="none"
      preserveAspectRatio="xMidYMid slice">
      <path
        d="M36 168V94H78M78 94L64 80M78 94L64 108"
        stroke={colors.surface}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M140 165H204M204 165L190 151M204 165L190 179"
        stroke={colors.surface}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M278 86H316V154M316 154L302 140M316 154L330 140"
        stroke={colors.surface}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
));

const HomeScreen = ({nav}: {nav: NavActions}) => {
  const {state} = useAppState();
  const todayKey = formatLocalDateKey();
  const completedToday = state.streak.lastDailyCompletedDate === todayKey;
  const dailyLocked = state.dailyFailedDate === todayKey;
  const [sheetState, setSheetState] = useState<{
    mode: 'lives' | 'dailyLocked';
    pendingTarget?: 'level' | 'daily';
  } | null>(null);

  const handlePlayLevel = () => {
    if (state.lives <= 0) {
      setSheetState({mode: 'lives', pendingTarget: 'level'});
      return;
    }
    nav.navigateToGame({mode: 'level', levelId: state.currentLevel});
  };

  const handlePlayDaily = () => {
    if (completedToday) {
      nav.navigateToDailyStreak();
      return;
    }
    if (dailyLocked) {
      setSheetState({mode: 'dailyLocked', pendingTarget: 'daily'});
      return;
    }
    nav.navigateToGame({mode: 'daily', dateKey: todayKey});
  };

  return (
    <div
      style={{
        flex: 1,
        position: 'relative',
        padding: '16px 20px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}>
      <DecorativeArrows />

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          position: 'relative',
          zIndex: 1,
        }}>
        <button
          type="button"
          onClick={nav.navigateToDailyStreak}
          style={{
            minHeight: 40,
            display: 'inline-flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: colors.surface,
            padding: '8px 12px',
            borderRadius: 20,
          }}>
          <FlameIcon size={16} color={colors.accent} />
          <AppText variant="captionBold" color={colors.text}>
            {state.streak.streak}d streak
          </AppText>
        </button>

        <LivesPill
          lives={state.lives}
          livesUpdatedAt={state.livesUpdatedAt}
          onPress={() => {
            if (state.lives < LIVES_CONFIG.maxLives) {
              setSheetState({mode: 'lives'});
            }
          }}
        />

        <div
          style={{
            minHeight: 40,
            display: 'inline-flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: colors.surface,
            padding: '8px 12px',
            borderRadius: 20,
          }}>
          <CoinIcon size={16} color={colors.accent} />
          <AppText variant="captionBold" color={colors.text}>
            {state.coins}
          </AppText>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px 0',
          position: 'relative',
          zIndex: 1,
        }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}>
          <div style={{marginTop: 2}}>
            <ArrowLogoIcon size={34} color={colors.accent} />
          </div>
          <AppText variant="logo" color={colors.text}>
            Vectra
          </AppText>
        </div>

        <AppText variant="h3" color={colors.accent} style={{marginTop: 10}}>
          Level {state.currentLevel}
        </AppText>
        <AppText
          variant="body"
          color={colors.textMuted}
          style={{marginTop: 6, textAlign: 'center'}}>
          Clear every arrow without a collision
        </AppText>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          position: 'relative',
          zIndex: 1,
        }}>
        <PillButton
          label="Play"
          variant="accent"
          height={68}
          onPress={handlePlayLevel}
        />

        <Card
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 18px',
          }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
              paddingRight: 12,
            }}>
            <AppText variant="h3" color={colors.text}>
              Daily puzzle
            </AppText>
            <DailyCountdown completedToday={completedToday} />
          </div>
          <button
            type="button"
            onClick={handlePlayDaily}
            style={{
              minWidth: 88,
              height: 48,
              borderRadius: radii.pill(48),
              border: `1.5px solid ${colors.accent}`,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 18px',
            }}>
            <AppText variant="buttonSmall" color={colors.accent}>
              {completedToday ? 'Done' : dailyLocked ? 'Retry' : 'Start'}
            </AppText>
          </button>
        </Card>
      </div>

      <OutOfLivesSheet
        visible={Boolean(sheetState)}
        mode={sheetState?.mode ?? 'lives'}
        onClose={() => setSheetState(null)}
        onUnlocked={() => {
          const target = sheetState?.pendingTarget;
          setSheetState(null);
          if (target === 'level') {
            nav.navigateToGame({mode: 'level', levelId: state.currentLevel});
          } else if (target === 'daily') {
            nav.navigateToGame({mode: 'daily', dateKey: todayKey});
          }
        }}
      />
    </div>
  );
};

export default HomeScreen;
