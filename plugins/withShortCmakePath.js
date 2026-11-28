const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withShortCmakePath(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (!cfg.modResults.contents.includes('buildStagingDirectory')) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        /android\s*\{/,
        `android {\n    externalNativeBuild {\n        cmake {\n            buildStagingDirectory = file("C:/agy/.cx")\n        }\n    }`
      );
    }
    return cfg;
  });
};
