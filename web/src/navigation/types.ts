export type TabId = 'HomeTab' | 'LevelsTab' | 'StatsTab' | 'SettingsTab';

export type GameRouteParams =
  | {mode: 'level'; levelId: number}
  | {mode: 'daily'; dateKey: string};

export type AppRoute =
  | {name: 'Tabs'; tab: TabId}
  | {name: 'Game'; params: GameRouteParams; key: string}
  | {name: 'DailyStreak'};

export type NavActions = {
  navigateToGame: (params: GameRouteParams) => void;
  replaceWithGame: (params: GameRouteParams) => void;
  navigateToDailyStreak: () => void;
  goBack: () => void;
  switchTab: (tab: TabId) => void;
};
