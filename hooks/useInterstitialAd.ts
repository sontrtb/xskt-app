import {
  markFullscreenAdActive,
  markFullscreenAdInactive,
} from '@/lib/adState';
import { useCallback, useEffect, useRef } from 'react';
import {
  AdShowOptions,
  RequestOptions,
  useInterstitialAd as useRNInterstitialAd,
} from 'react-native-google-mobile-ads';

/**
 * Wraps `useInterstitialAd` to coordinate full-screen presentation state with App Open Ads.
 */
export function useInterstitialAd(
  adUnitId: string | null,
  requestOptions?: RequestOptions
) {
  const ad = useRNInterstitialAd(adUnitId, requestOptions);
  const { load: adLoad, show: adShow, isLoaded, isOpened, isClosed, error } = ad;

  const tokenRef = useRef<symbol | null>(null);
  const isLoadedRef = useRef(false);

  const getToken = useCallback(() => {
    if (!tokenRef.current) {
      tokenRef.current = Symbol('interstitial-ad');
    }
    return tokenRef.current;
  }, []);

  useEffect(() => {
    getToken();
    return () => {
      if (tokenRef.current) {
        markFullscreenAdInactive(tokenRef.current, true);
      }
    };
  }, [getToken]);

  useEffect(() => {
    isLoadedRef.current = isLoaded;
  }, [isLoaded]);

  useEffect(() => {
    const token = getToken();
    if (isOpened && !isClosed) {
      markFullscreenAdActive(token);
    } else if (isClosed || error) {
      markFullscreenAdInactive(token, true);
    }
  }, [isOpened, isClosed, error, getToken]);

  const wrappedLoad = useCallback(() => {
    if (tokenRef.current) {
      markFullscreenAdInactive(tokenRef.current, true);
    }
    adLoad();
  }, [adLoad]);

  const wrappedShow = useCallback(
    (showOptions?: AdShowOptions) => {
      const token = getToken();
      if (isLoadedRef.current) {
        markFullscreenAdActive(token);
      }
      try {
        adShow(showOptions);
      } catch (err) {
        markFullscreenAdInactive(token, false);
        throw err;
      }
    },
    [adShow, getToken]
  );

  return {
    ...ad,
    load: wrappedLoad,
    show: wrappedShow,
  };
}

export default useInterstitialAd;
