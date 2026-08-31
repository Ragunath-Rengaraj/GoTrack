const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
	resolver: {
		resolveRequest: (context, moduleName, platform) => {
			if (moduleName.endsWith('src/private/featureflags/ReactNativeFeatureFlags')) {
				return {
					type: 'sourceFile',
					filePath: path.join(
						__dirname,
						'node_modules/react-native/src/private/featureflags/ReactNativeFeatureFlags.js',
					),
				};
			}

			return context.resolveRequest(context, moduleName, platform);
		},
	},
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
