import { adUnitAppOpenId } from '@/configs/admod';
import {
  isFullscreenAdActiveOrRecent,
  markFullscreenAdActive,
  markFullscreenAdInactive,
} from '@/lib/adState';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { AdEventType, AppOpenAd } from 'react-native-google-mobile-ads';

const AD_EXPIRATION_MS = 4 * 60 * 60 * 1000;
const COLD_START_SHOW_TIMEOUT_MS = 8 * 1000;
const MIN_BACKGROUND_MS = 5 * 1000;
const POST_CLOSE_GRACE_MS = 3 * 1000;

interface UseAppOpenAdOptions {
  isAdsInitialized: boolean;
  isAppReady: boolean;
}

/**
 * Manages loading and showing AdMob App Open Ads on cold start and foreground resume.
 */
export default function useAppOpenAd({
  isAdsInitialized,
  isAppReady,
}: UseAppOpenAdOptions) {
  const adRef = useRef<AppOpenAd | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const adTokenRef = useRef<symbol | null>(null);
  const isAdsInitializedRef = useRef(false);
  const isAppReadyRef = useRef(false);
  const isShowingRef = useRef(false);
  const hasShownColdStartRef = useRef(false);
  const mountTimeRef = useRef(0);
  const adLoadedAtRef = useRef<number | null>(null);
  const backgroundedAtRef = useRef<number | null>(null);
  const lastClosedAtRef = useRef(0);
  const showAdIfAvailableRef = useRef<() => void>(() => {});

  const getAdToken = useCallback(() => {
    if (!adTokenRef.current) {
      adTokenRef.current = Symbol('app-open-ad');
    }
    return adTokenRef.current;
  }, []);

  const loadAd = useCallback((recreate = false) => {
    if (!isAdsInitializedRef.current) {
      return;
    }

    if (recreate) {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      adRef.current?.removeAllListeners();
      adRef.current = null;
    }

    if (!adRef.current) {
      const ad = AppOpenAd.createForAdRequest(adUnitAppOpenId, {
        requestNonPersonalizedAdsOnly: true,
      });

      unsubscribeRef.current = ad.addAdEventsListener(({ type, payload }) => {
        switch (type) {
          case AdEventType.LOADED:
            adLoadedAtRef.current = Date.now();
            if (
              !hasShownColdStartRef.current &&
              isAppReadyRef.current &&
              AppState.currentState === 'active' &&
              !isFullscreenAdActiveOrRecent() &&
              Date.now() - mountTimeRef.current <= COLD_START_SHOW_TIMEOUT_MS
            ) {
              hasShownColdStartRef.current = true;
              showAdIfAvailableRef.current();
            }
            break;

          case AdEventType.OPENED:
            isShowingRef.current = true;
            markFullscreenAdActive(getAdToken());
            break;

          case AdEventType.CLOSED:
            isShowingRef.current = false;
            markFullscreenAdInactive(getAdToken(), true);
            lastClosedAtRef.current = Date.now();
            adLoadedAtRef.current = null;
            // Preload the next ad on the same instance to avoid leaking native listeners.
            ad.load();
            break;

          case AdEventType.ERROR:
            isShowingRef.current = false;
            markFullscreenAdInactive(getAdToken(), false);
            adLoadedAtRef.current = null;
            console.log('AppOpenAd error:', payload);
            break;
        }
      });

      adRef.current = ad;
    }

    adRef.current.load();
  }, [getAdToken]);

  const showAdIfAvailable = useCallback(() => {
    if (
      !isAdsInitializedRef.current ||
      !isAppReadyRef.current ||
      isShowingRef.current ||
      isFullscreenAdActiveOrRecent() ||
      Date.now() - lastClosedAtRef.current < POST_CLOSE_GRACE_MS
    ) {
      return;
    }

    const ad = adRef.current;
    if (!ad || !ad.loaded) {
      loadAd(false);
      return;
    }

    if (
      adLoadedAtRef.current !== null &&
      Date.now() - adLoadedAtRef.current >= AD_EXPIRATION_MS
    ) {
      adLoadedAtRef.current = null;
      // Recreate expired instance because MobileAd._loaded remains true and blocks ad.load().
      loadAd(true);
      return;
    }

    const token = getAdToken();
    isShowingRef.current = true;
    markFullscreenAdActive(token);
    try {
      Promise.resolve(ad.show()).catch((error) => {
        console.log('AppOpenAd show error:', error);
        isShowingRef.current = false;
        markFullscreenAdInactive(token, false);
        adLoadedAtRef.current = null;
        loadAd(true);
      });
    } catch (error) {
      console.log('AppOpenAd show error:', error);
      isShowingRef.current = false;
      markFullscreenAdInactive(token, false);
      adLoadedAtRef.current = null;
      loadAd(true);
    }
  }, [getAdToken, loadAd]);

  useEffect(() => {
    showAdIfAvailableRef.current = showAdIfAvailable;
  }, [showAdIfAvailable]);

  useEffect(() => {
    mountTimeRef.current = Date.now();
    getAdToken();
    return () => {
      if (adTokenRef.current) {
        markFullscreenAdInactive(adTokenRef.current, false);
      }
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      adRef.current?.removeAllListeners();
      adRef.current = null;
    };
  }, [getAdToken]);

  useEffect(() => {
    isAdsInitializedRef.current = isAdsInitialized;
    if (isAdsInitialized) {
      loadAd(false);
    }
  }, [isAdsInitialized, loadAd]);

  useEffect(() => {
    isAppReadyRef.current = isAppReady;
    if (
      isAppReady &&
      !hasShownColdStartRef.current &&
      adRef.current?.loaded &&
      AppState.currentState === 'active' &&
      !isFullscreenAdActiveOrRecent() &&
      Date.now() - mountTimeRef.current <= COLD_START_SHOW_TIMEOUT_MS
    ) {
      hasShownColdStartRef.current = true;
      showAdIfAvailable();
    }
  }, [isAppReady, showAdIfAvailable]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'background') {
        hasShownColdStartRef.current = true;
        if (!isShowingRef.current && !isFullscreenAdActiveOrRecent()) {
          backgroundedAtRef.current = Date.now();
        }
      } else if (nextAppState === 'active' && backgroundedAtRef.current !== null) {
        const backgroundDuration = Date.now() - backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        if (
          backgroundDuration >= MIN_BACKGROUND_MS &&
          !isFullscreenAdActiveOrRecent()
        ) {
          showAdIfAvailable();
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [showAdIfAvailable]);
}
