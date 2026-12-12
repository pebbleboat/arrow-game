export type TabParamList = {
  HomeTab: undefined;
  LevelsTab: undefined;
  StatsTab: undefined;
  SettingsTab: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  Game:
    | {mode: 'level'; levelId: number}
    | {mode: 'daily'; dateKey: string};
  DailyStreak: undefined;
};
