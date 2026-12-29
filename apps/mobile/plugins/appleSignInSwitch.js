const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * `expo-apple-authentication` asks for Apple's sign-in permission as soon as it is installed. While
 * `ios.usesAppleSignIn` is false the app has not been given it, and a build that asks for it fails.
 */
module.exports = (config) => withEntitlementsPlist(config, (mod) => {
  if (!mod.ios?.usesAppleSignIn) delete mod.modResults['com.apple.developer.applesignin'];
  return mod;
});
