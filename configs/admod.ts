import { TestIds } from "react-native-google-mobile-ads";

const adUnitBannerId = __DEV__ ? TestIds.ADAPTIVE_BANNER : 'ca-app-pub-2353852958898810/7695296145';

const adUnitInterstitialId = __DEV__ ? TestIds.INTERSTITIAL : 'ca-app-pub-2353852958898810/6547727822';

const adUnitAppOpenId = __DEV__ ? TestIds.APP_OPEN : 'ca-app-pub-2353852958898810/6049871086';


export {
    adUnitAppOpenId,
    adUnitBannerId,
    adUnitInterstitialId
};

