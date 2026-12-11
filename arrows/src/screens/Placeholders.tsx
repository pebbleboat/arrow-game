import React from 'react';
import {StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AppText} from '../components/ui';
import {colors} from '../theme';

const Placeholder = ({title}: {title: string}) => (
  <SafeAreaView style={styles.root}>
    <AppText variant="h2" color={colors.text}>
      {title}
    </AppText>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export const LevelsPlaceholder = () => <Placeholder title="Levels" />;
export const StatsPlaceholder = () => <Placeholder title="Stats" />;
export const SettingsPlaceholder = () => <Placeholder title="Settings" />;
export const DailyStreakPlaceholder = () => (
  <Placeholder title="Daily Streak" />
);
