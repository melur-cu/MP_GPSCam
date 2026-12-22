// Store build numbers come from the version, so 1.2.3 becomes 10203. Raise "version" in app.json for each release.
module.exports = ({ config }) => {
  const [major, minor, patch] = config.version.split('.').map(Number);
  const build = major * 10000 + minor * 100 + patch;
  return {
    ...config,
    ios: { ...config.ios, buildNumber: String(build) },
    android: { ...config.android, versionCode: build },
  };
};
