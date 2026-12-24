import ModalReview from '@/components/commons/ModalReview';
import ModalUpdate from '@/components/commons/ModalUpdate';
import useAppOpenAd from '@/hooks/useAppOpenAd';
import { useAppReview } from '@/stores/useAppReview';
import {
  QueryClient,
  QueryClientProvider
} from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import mobileAds from 'react-native-google-mobile-ads';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import Toast from "react-native-toast-message";
import Routers from "./routers";

const queryClient = new QueryClient()

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const incLaunchCount = useAppReview((state) => state.incLaunchCount);
  const [isAdsInitialized, setIsAdsInitialized] = useState(false);

  const [loaded] = useFonts({
    "LexendDeca-Thin": require("../assets/fonts/LexendDeca-Thin.ttf"),
    "LexendDeca-ExtraLight": require("../assets/fonts/LexendDeca-ExtraLight.ttf"),
    "LexendDeca-Light": require("../assets/fonts/LexendDeca-Light.ttf"),
    "LexendDeca-Regular": require("../assets/fonts/LexendDeca-Regular.ttf"),
    "LexendDeca-Medium": require("../assets/fonts/LexendDeca-Medium.ttf"),
    "LexendDeca-SemiBold": require("../assets/fonts/LexendDeca-SemiBold.ttf"),
    "LexendDeca-Bold": require("../assets/fonts/LexendDeca-Bold.ttf"),
    "LexendDeca-ExtraBold": require("../assets/fonts/LexendDeca-ExtraBold.ttf"),
    "LexendDeca-Black": require("../assets/fonts/LexendDeca-Black.ttf"),
  });

  useEffect(() => {
    incLaunchCount();
  }, []);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hide();
    }
  }, [loaded]);

  useEffect(() => {
    mobileAds()
      .initialize()
      .then(adapterStatuses => {
        console.log("Mobile Ads status:", adapterStatuses);
        setIsAdsInitialized(true);
      })
      .catch(error => {
        console.log("Mobile Ads init error:", error);
      });
  }, []);

  useAppOpenAd({ isAdsInitialized, isAppReady: loaded });

  if (!loaded) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView>
        <KeyboardProvider>
          <Routers />
          <Toast
            position="top"
            visibilityTime={3000}
          />
          <ModalUpdate />
          <ModalReview />
        </KeyboardProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  )
}
