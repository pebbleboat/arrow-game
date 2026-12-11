import React, {useMemo} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  CoinIcon,
  FlameIcon,
  HintIcon,
  StarIcon,
} from '../components/icons/Icons';
import {AppText, Card} from '../components/ui';
import {useAppState} from '../context/AppContext';
import {colors} from '../theme';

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
    <SafeAreaView edges={['top']} style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <AppText variant="h1" color={colors.text} style={styles.title}>
          Stats
        </AppText>
        <AppText variant="body" color={colors.textMuted} style={styles.sub}>
          Your progress across levels and daily puzzles
        </AppText>

        <View style={styles.grid}>
          <Card style={styles.statCard}>
            <StarIcon size={24} color={colors.accent} filled />
            <AppText variant="h2" color={colors.text} style={styles.statVal}>
              {totalStars}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Total Stars
            </AppText>
          </Card>

          <Card style={styles.statCard}>
            <FlameIcon size={24} color={colors.accent} />
            <AppText variant="h2" color={colors.text} style={styles.statVal}>
              {state.streak.streak}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Day Streak
            </AppText>
          </Card>

          <Card style={styles.statCard}>
            <CoinIcon size={24} color={colors.accent} />
            <AppText variant="h2" color={colors.text} style={styles.statVal}>
              {state.coins}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Coins
            </AppText>
          </Card>

          <Card style={styles.statCard}>
            <HintIcon size={24} color={colors.accent} />
            <AppText variant="h2" color={colors.text} style={styles.statVal}>
              {state.hints}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Hints Owned
            </AppText>
          </Card>
        </View>

        <Card style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <AppText variant="body" color={colors.textMuted}>
              Levels cleared
            </AppText>
            <AppText variant="bodyBold" color={colors.text}>
              {state.completedLevelsCount}
            </AppText>
          </View>
          <View style={styles.summaryRow}>
            <AppText variant="body" color={colors.textMuted}>
              Dailies solved
            </AppText>
            <AppText variant="bodyBold" color={colors.text}>
              {state.dailyCompletedDates.length}
            </AppText>
          </View>
          <View style={styles.summaryRow}>
            <AppText variant="body" color={colors.textMuted}>
              Total arrows cleared
            </AppText>
            <AppText variant="bodyBold" color={colors.text}>
              {state.totalMoves}
            </AppText>
          </View>
        </Card>

        {recentBestLevels.length > 0 ? (
          <View style={styles.recordsSection}>
            <AppText
              variant="h3"
              color={colors.text}
              style={styles.recordsTitle}>
              Best Times
            </AppText>
            <Card style={styles.recordsCard}>
              {recentBestLevels.map(item => (
                <View key={item.level} style={styles.recordRow}>
                  <AppText variant="bodyBold" color={colors.text}>
                    Level {item.level}
                  </AppText>
                  <View style={styles.recordRight}>
                    <View style={styles.miniStars}>
                      {[1, 2, 3].map(idx => (
                        <StarIcon
                          key={idx}
                          size={12}
                          color={
                            item.stars >= idx ? colors.accent : colors.border
                          }
                          filled={item.stars >= idx}
                        />
                      ))}
                    </View>
                    <AppText variant="bodyBold" color={colors.primaryLight}>
                      {formatSeconds(item.ms)}
                    </AppText>
                  </View>
                </View>
              ))}
            </Card>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
  },
  title: {
    marginBottom: 4,
  },
  sub: {
    marginBottom: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: 18,
  },
  statVal: {
    marginTop: 8,
  },
  summaryCard: {
    marginTop: 14,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recordsSection: {
    marginTop: 22,
  },
  recordsTitle: {
    marginBottom: 10,
  },
  recordsCard: {
    gap: 12,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  miniStars: {
    flexDirection: 'row',
    gap: 2,
  },
});

export default StatsScreen;
