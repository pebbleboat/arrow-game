import {useEffect, useMemo, useState} from 'react';
import {ECONOMY} from '@config/game';
import {formatLocalDateKey, getWeekStreakDays} from '@shared-services/daily';
import {colors} from '@theme/colors';
import OutOfLivesSheet from '../components/game/OutOfLivesSheet';
import {
  CheckIcon,
  ChevronLeftIcon,
  FlameIcon,
  GiftIcon,
} from '../components/icons/Icons';
import {AppText, Card, PillButton} from '../components/ui';
import {useAppState} from '../context/AppContext';
import type {NavActions} from '../navigation/types';

const DailyStreakScreen = ({nav}: {nav: NavActions}) => {
  const {state} = useAppState();
  const todayKey = formatLocalDateKey();
  const completedToday = state.streak.lastDailyCompletedDate === todayKey;
  const dailyLocked = state.dailyFailedDate === todayKey && !completedToday;
  const [showDailyUnlock, setShowDailyUnlock] = useState(false);

  const weekDays = useMemo(
    () => getWeekStreakDays(state.streak, todayKey),
    [state.streak, todayKey],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showDailyUnlock) {
        nav.goBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nav, showDailyUnlock]);

  return (
    <div style={{flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
      <div style={{padding: '12px 20px 0'}}>
        <button
          type="button"
          onClick={nav.goBack}
          aria-label="Back"
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.surface,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <ChevronLeftIcon size={20} color={colors.text} />
        </button>
      </div>

      <div
        className="scroll-area"
        style={{padding: '12px 20px 24px'}}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            marginBottom: 28,
          }}>
          <FlameIcon size={72} color={colors.accent} />
          <AppText variant="statHero" color={colors.text} style={{marginTop: 12}}>
            {state.streak.streak} {state.streak.streak === 1 ? 'day' : 'days'}
          </AppText>
          <AppText variant="body" color={colors.textMuted}>
            {completedToday
              ? 'Today is complete! Come back tomorrow'
              : 'Play today to keep your streak alive'}
          </AppText>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 28,
          }}>
          {weekDays.map(day => {
            const isDone = day.status === 'done';
            const isToday = day.status === 'today';
            return (
              <div
                key={day.dateKey}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                }}>
                <AppText variant="caption" color={colors.textMuted}>
                  {day.label}
                </AppText>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isDone
                      ? colors.accent
                      : isToday
                        ? colors.primary
                        : colors.surface,
                    border: isToday ? `2px solid ${colors.text}` : 'none',
                  }}>
                  {isDone ? (
                    <CheckIcon size={18} color={colors.accentText} />
                  ) : (
                    <AppText
                      variant="captionBold"
                      color={isToday ? colors.text : colors.textMuted}>
                      {day.dayNumber}
                    </AppText>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          <Card
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            <div style={{flex: 1, paddingRight: 12}}>
              <AppText variant="caption" color={colors.textMuted}>
                Day 7 reward
              </AppText>
              <br />
              <AppText variant="h3" color={colors.text} style={{marginTop: 4}}>
                {ECONOMY.day7BonusCoins} coins + {ECONOMY.day7BonusHints} hints
              </AppText>
            </div>
            <GiftIcon size={34} color={colors.accent} />
          </Card>

          <Card style={{padding: '16px 20px'}}>
            <AppText variant="body" color={colors.textMuted}>
              Streak freeze: {state.streak.freezes} owned. It protects one missed
              day.
            </AppText>
          </Card>
        </div>
      </div>

      <div style={{padding: '8px 20px 20px'}}>
        <PillButton
          label={
            completedToday
              ? 'Play daily again'
              : dailyLocked
                ? 'Unlock daily attempt'
                : "Play today's puzzle"
          }
          variant="accent"
          height={60}
          onPress={() => {
            if (dailyLocked) {
              setShowDailyUnlock(true);
              return;
            }
            nav.navigateToGame({mode: 'daily', dateKey: todayKey});
          }}
        />
      </div>

      <OutOfLivesSheet
        visible={showDailyUnlock}
        mode="dailyLocked"
        onClose={() => setShowDailyUnlock(false)}
        onUnlocked={() => {
          setShowDailyUnlock(false);
          nav.navigateToGame({mode: 'daily', dateKey: todayKey});
        }}
      />
    </div>
  );
};

export default DailyStreakScreen;
