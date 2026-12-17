import {useCallback, useEffect, useMemo, useState} from 'react';
import {colors} from '@theme/colors';
import {
  HomeIcon,
  LevelsIcon,
  SettingsIcon,
  StatsIcon,
} from './components/icons/Icons';
import {AppText} from './components/ui';
import {AppProvider, useAppState} from './context/AppContext';
import type {AppRoute, GameRouteParams, NavActions, TabId} from './navigation/types';
import DailyStreakScreen from './screens/DailyStreakScreen';
import GameScreen from './screens/GameScreen';
import HomeScreen from './screens/HomeScreen';
import LevelsScreen from './screens/LevelsScreen';
import SettingsScreen from './screens/SettingsScreen';
import StatsScreen from './screens/StatsScreen';
import {feedback} from './services/feedback';

const TABS: Array<{id: TabId; label: string}> = [
  {id: 'HomeTab', label: 'Home'},
  {id: 'LevelsTab', label: 'Levels'},
  {id: 'StatsTab', label: 'Stats'},
  {id: 'SettingsTab', label: 'Settings'},
];

function TabIcon({id, color}: {id: TabId; color: string}) {
  switch (id) {
    case 'HomeTab':
      return <HomeIcon size={20} color={color} />;
    case 'LevelsTab':
      return <LevelsIcon size={20} color={color} />;
    case 'StatsTab':
      return <StatsIcon size={20} color={color} />;
    case 'SettingsTab':
      return <SettingsIcon size={20} color={color} />;
  }
}

function AppShell() {
  const {hydrated} = useAppState();
  const [stack, setStack] = useState<AppRoute[]>([
    {name: 'Tabs', tab: 'HomeTab'},
  ]);

  const current = stack[stack.length - 1];

  const navigateToGame = useCallback((params: GameRouteParams) => {
    const key =
      params.mode === 'daily'
        ? `daily-${params.dateKey}-${Date.now()}`
        : `level-${params.levelId}-${Date.now()}`;
    setStack(prev => [...prev, {name: 'Game', params, key}]);
  }, []);

  const replaceWithGame = useCallback((params: GameRouteParams) => {
    const key =
      params.mode === 'daily'
        ? `daily-${params.dateKey}-${Date.now()}`
        : `level-${params.levelId}-${Date.now()}`;
    setStack(prev => [...prev.slice(0, -1), {name: 'Game', params, key}]);
  }, []);

  const navigateToDailyStreak = useCallback(() => {
    setStack(prev => [...prev, {name: 'DailyStreak'}]);
  }, []);

  const goBack = useCallback(() => {
    setStack(prev => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const switchTab = useCallback((tab: TabId) => {
    setStack([{name: 'Tabs', tab}]);
  }, []);

  const nav = useMemo<NavActions>(
    () => ({
      navigateToGame,
      replaceWithGame,
      navigateToDailyStreak,
      goBack,
      switchTab,
    }),
    [
      goBack,
      navigateToDailyStreak,
      navigateToGame,
      replaceWithGame,
      switchTab,
    ],
  );

  if (!hydrated) {
    return (
      <div className="app-shell">
        <div
          className="app-frame"
          style={{alignItems: 'center', justifyContent: 'center'}}>
          <AppText variant="h2" color={colors.accent}>
            Vectra
          </AppText>
          <AppText variant="caption" color={colors.textMuted} style={{marginTop: 8}}>
            Loading puzzles…
          </AppText>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="app-frame">
        {current.name === 'Game' ? (
          <GameScreen key={current.key} params={current.params} nav={nav} />
        ) : current.name === 'DailyStreak' ? (
          <DailyStreakScreen nav={nav} />
        ) : (
          <>
            <div style={{flex: 1, display: 'flex', minHeight: 0}}>
              {current.tab === 'HomeTab' ? (
                <HomeScreen nav={nav} />
              ) : current.tab === 'LevelsTab' ? (
                <LevelsScreen nav={nav} />
              ) : current.tab === 'StatsTab' ? (
                <StatsScreen />
              ) : (
                <SettingsScreen />
              )}
            </div>

            <nav
              aria-label="Main navigation"
              style={{
                display: 'flex',
                flexDirection: 'row',
                backgroundColor: colors.surfaceDeep,
                borderTop: `1px solid ${colors.border}`,
                height: 64,
                paddingBottom: 4,
                paddingTop: 6,
                flexShrink: 0,
              }}>
              {TABS.map(tab => {
                const active = current.tab === tab.id;
                const color = active ? colors.accent : colors.textMuted;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchTab(tab.id)}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                    }}>
                    <TabIcon id={tab.id} color={color} />
                    <AppText variant="caption" color={color} style={{fontSize: 12}}>
                      {tab.label}
                    </AppText>
                  </button>
                );
              })}
            </nav>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    feedback.preload();
  }, []);

  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
