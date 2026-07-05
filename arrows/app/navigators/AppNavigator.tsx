import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {NavigationContainer} from '@react-navigation/native';
import React from 'react';
import Home from '../screens/home';
import Level from '../screens/level';
import ScreenNames from '../utils/ScreenNames';

export type RootStackParamList = {
  [ScreenNames.HOME]: undefined;
  [ScreenNames.LEVEL]: {levelId: number};
};

const {Navigator, Screen} = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Navigator screenOptions={{headerShown: false}}>
        <Screen name={ScreenNames.HOME} component={Home} />
        <Screen name={ScreenNames.LEVEL} component={Level} />
      </Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
