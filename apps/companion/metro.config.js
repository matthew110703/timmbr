const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

// Expo SDK 52+ (@expo/metro-config) automatically configures watchFolders and
// node_modules resolution for pnpm monorepos.
const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './global.css' });
