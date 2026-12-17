import {useMemo} from 'react';
import {colors} from '@theme/colors';
import {CoinIcon, FlameIcon, HintIcon, StarIcon} from '../components/icons/Icons';
import {AppText, Card} from '../components/ui';
import {useAppState} from '../context/AppContext';

const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

const StatsScreen = () => {
  const {state} = useAppState();

  const totalStars = useMemo(
    () =>
      Object.values(state.starsByLevel).reduce<number>(
        (sum, s) => sum + s,
        0,
      ),
    [state.starsByLevel],
  );

  const recentBestLevels = useMemo(
    () =>
      Object.entries(state.bestTimeByLevel)
        .map(([lvl, ms]) => ({
          level: Number(lvl),
          ms,
          stars: state.starsByLevel[Number(lvl)] ?? 1,
        }))
        .sort((a, b) => b.level - a.level)
        .slice(0, 8),
    [state.bestTimeByLevel, state.starsByLevel],
  );

  return (
    <div className="scroll-area" style={{padding: '16px 20px 28px'}}>
      <AppText variant="h1" color={colors.text} style={{marginBottom: 4}}>
        Stats
      </AppText>
      <br />
      <AppText
        variant="body"
        color={colors.textMuted}
        style={{marginBottom: 20}}>
        Your progress across levels and daily puzzles
      </AppText>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 12,
        }}>
        <Card
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '18px 12px',
          }}>
          <StarIcon size={24} color={colors.accent} filled />
          <AppText variant="h2" color={colors.text} style={{marginTop: 8}}>
            {totalStars}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Total Stars
          </AppText>
        </Card>

        <Card
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '18px 12px',
          }}>
          <FlameIcon size={24} color={colors.accent} />
          <AppText variant="h2" color={colors.text} style={{marginTop: 8}}>
            {state.streak.streak}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Day Streak
          </AppText>
        </Card>

        <Card
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '18px 12px',
          }}>
          <CoinIcon size={24} color={colors.accent} />
          <AppText variant="h2" color={colors.text} style={{marginTop: 8}}>
            {state.coins}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Coins
          </AppText>
        </Card>

        <Card
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '18px 12px',
          }}>
          <HintIcon size={24} color={colors.accent} />
          <AppText variant="h2" color={colors.text} style={{marginTop: 8}}>
            {state.hints}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            Hints Owned
          </AppText>
        </Card>
      </div>

      <Card
        style={{
          marginTop: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
          <AppText variant="body" color={colors.textMuted}>
            Levels cleared
          </AppText>
          <AppText variant="bodyBold" color={colors.text}>
            {state.completedLevelsCount}
          </AppText>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
          <AppText variant="body" color={colors.textMuted}>
            Dailies solved
          </AppText>
          <AppText variant="bodyBold" color={colors.text}>
            {state.dailyCompletedDates.length}
          </AppText>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
          <AppText variant="body" color={colors.textMuted}>
            Total arrows cleared
          </AppText>
          <AppText variant="bodyBold" color={colors.text}>
            {state.totalMoves}
          </AppText>
        </div>
      </Card>

      {recentBestLevels.length > 0 ? (
        <div style={{marginTop: 22}}>
          <AppText
            variant="h3"
            color={colors.text}
            style={{marginBottom: 10}}>
            Best Times
          </AppText>
          <Card style={{display: 'flex', flexDirection: 'column', gap: 12}}>
            {recentBestLevels.map(item => (
              <div
                key={item.level}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <AppText variant="bodyBold" color={colors.text}>
                  Level {item.level}
                </AppText>
                <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                  <div style={{display: 'flex', gap: 2}}>
                    {[1, 2, 3].map(idx => (
                      <StarIcon
                        key={idx}
                        size={12}
                        color={item.stars >= idx ? colors.accent : colors.border}
                        filled={item.stars >= idx}
                      />
                    ))}
                  </div>
                  <AppText variant="bodyBold" color={colors.primaryLight}>
                    {formatSeconds(item.ms)}
                  </AppText>
                </div>
              </div>
            ))}
          </Card>
        </div>
      ) : null}
    </div>
  );
};

export default StatsScreen;
