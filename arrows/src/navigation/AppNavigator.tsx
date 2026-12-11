import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {DarkTheme, NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  HomeIcon,
  LevelsIcon,
  SettingsIcon,
  StatsIcon,
} from '../components/icons/Icons';
import DailyStreakScreen from '../screens/DailyStreakScreen';
import GameScreen from '../screens/GameScreen';
import HomeScreen from '../screens/HomeScreen';
import LevelsScreen from '../screens/LevelsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import StatsScreen from '../screens/StatsScreen';
import {colors, fonts} from '../theme';
import type {RootStackParamList, TabParamList} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const NAV_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.surfaceDeep,
    text: colors.text,
    border: colors.border,
    primary: colors.accent,
  },
};

const renderHomeIcon = ({color}: {color: string}) => (
  <HomeIcon size={20} color={color} />
);
const renderLevelsIcon = ({color}: {color: string}) => (
  <LevelsIcon size={20} color={color} />
);
const renderStatsIcon = ({color}: {color: string}) => (
  <StatsIcon size={20} color={color} />
);
const renderSettingsIcon = ({color}: {color: string}) => (
  <SettingsIcon size={20} color={color} />
);

const MainTabs = () => {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(8, insets.bottom);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surfaceDeep,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.headingSemiBold,
          fontSize: 12,
        },
      }}>
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{title: 'Home', tabBarIcon: renderHomeIcon}}
      />
      <Tab.Screen
        name="LevelsTab"
        component={LevelsScreen}
        options={{title: 'Levels', tabBarIcon: renderLevelsIcon}}
      />
      <Tab.Screen
        name="StatsTab"
        component={StatsScreen}
        options={{title: 'Stats', tabBarIcon: renderStatsIcon}}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{title: 'Settings', tabBarIcon: renderSettingsIcon}}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => (
  <NavigationContainer theme={NAV_THEME}>
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {backgroundColor: colors.bg},
      }}>
      <Stack.Screen name="Tabs" component={MainTabs} />
      <Stack.Screen name="Game" component={GameScreen} />
      <Stack.Screen name="DailyStreak" component={DailyStreakScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);

export default AppNavigator;
