import React, {useEffect} from 'react';
import {StatusBar} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {AdsProvider} from './app/ads/AdsContext';
import {AppProvider} from './src/context/AppContext';
import {feedback} from './src/services/feedback';
import {colors} from './src/theme';

import AppNavigator from './src/navigation/AppNavigator';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: Infinity,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  useEffect(() => {
    feedback.preload();
  }, []);

  return (
    <GestureHandlerRootView style={{flex: 1, backgroundColor: colors.bg}}>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <AdsProvider>
            <SafeAreaProvider>
              <StatusBar barStyle="light-content" backgroundColor={colors.bg} />
              <AppNavigator />
            </SafeAreaProvider>
          </AdsProvider>
        </AppProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

export default App;
