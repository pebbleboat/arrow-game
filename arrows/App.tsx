import React, {useEffect} from 'react';
import {StatusBar, StyleSheet} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {AdsProvider} from './app/ads/AdsContext';
import {AppProvider} from './src/context/AppContext';
import {feedback} from './src/services/feedback';
import {colors} from './src/theme';

import AppNavigator from './src/navigation/AppNavigator';

function App() {
  useEffect(() => {
    feedback.preload();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <AppProvider>
        <AdsProvider>
          <SafeAreaProvider>
            <StatusBar barStyle="light-content" backgroundColor={colors.bg} />
            <AppNavigator />
          </SafeAreaProvider>
        </AdsProvider>
      </AppProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});

export default App;
