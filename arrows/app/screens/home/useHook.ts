import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useFocusEffect} from '@react-navigation/native';
import {useCallback, useState} from 'react';
import {localstorageKeys} from '../../utils/localstorageKeys';
import ScreenNames from '../../utils/ScreenNames';

type RootStackParamList = {
  [ScreenNames.HOME]: undefined;
  [ScreenNames.LEVEL]: {levelId: number};
};

const useHook = (
  navigation: NativeStackNavigationProp<
    RootStackParamList,
    typeof ScreenNames.HOME
  >,
) => {
  const [currentLevel, setCurrentLevel] = useState(1);

  // Re-read progress every time Home regains focus (e.g. after completing a
  // level) so the "Level N" label and Play button stay in sync.
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(localstorageKeys.CURRENT_LEVEL).then(val => {
        const parsed = Number(val);
        if (val && Number.isFinite(parsed) && parsed >= 1) {
          setCurrentLevel(parsed);
        }
      });
    }, []),
  );

  const onPlay = () => {
    navigation.navigate(ScreenNames.LEVEL, {levelId: currentLevel});
  };

  return {currentLevel, onPlay};
};

export default useHook;
