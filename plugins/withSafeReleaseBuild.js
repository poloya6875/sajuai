const fs = require('fs');
const path = require('path');
const { withGradleProperties, withDangerousMod } = require('expo/config-plugins');

const SAFE_PROGUARD_RULES = `
# --- Keep WorkManager / Room / Startup / Google Mobile Ads / Expo Modules ---
-keep class androidx.work.** { *; }
-keep class * extends androidx.work.ListenableWorker { *; }
-keep class androidx.room.** { *; }
-keep class * extends androidx.room.RoomDatabase { *; }
-keep @androidx.annotation.Keep class * { *; }
-keep class androidx.startup.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep class io.invertase.googlemobileads.** { *; }
-keep class expo.modules.** { *; }
`;

module.exports = function withSafeReleaseBuild(config) {
  config = withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const setProp = (key, value) => {
      const existing = props.find((item) => item.type === 'property' && item.key === key);
      if (existing) {
        existing.value = value;
      } else {
        props.push({ type: 'property', key, value });
      }
    };

    // Disable R8 class stripping/obfuscation in release builds so WorkDatabase_Impl,
    // Google Mobile Ads SDK, and Expo native modules never crash via Class.forName reflection.
    setProp('android.enableMinifyInReleaseBuilds', 'false');
    setProp('android.enableShrinkResourcesInReleaseBuilds', 'false');
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const proguardPath = path.join(
        cfg.modRequest.platformProjectRoot,
        'app',
        'proguard-rules.pro'
      );
      if (fs.existsSync(proguardPath)) {
        const current = fs.readFileSync(proguardPath, 'utf8');
        if (!current.includes('androidx.work.**')) {
          fs.writeFileSync(proguardPath, `${current}\n${SAFE_PROGUARD_RULES}`, 'utf8');
        }
      }
      return cfg;
    },
  ]);

  return config;
};
