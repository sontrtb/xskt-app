const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Switches Android release builds from `proguard-android.txt` (which disables optimization)
 * to `proguard-android-optimize.txt` so R8 enables full shrinking, obfuscation, and optimization.
 */
const withAndroidProguardOptimize = (config) => {
  return withAppBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language === 'groovy') {
      modConfig.modResults.contents = modConfig.modResults.contents.replace(
        /getDefaultProguardFile\((["'])proguard-android\.txt\1\)/g,
        'getDefaultProguardFile("proguard-android-optimize.txt")'
      );
    }
    return modConfig;
  });
};

module.exports = withAndroidProguardOptimize;
