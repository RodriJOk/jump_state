/**
 * Configuración de Expo.
 *
 * Credenciales AdMob (App ID) — archivo `.env` en la raíz del proyecto:
 *   EXPO_PUBLIC_ADMOB_ANDROID_APP_ID=ca-app-pub-xxxxxxxx~xxxxxxxx
 *   EXPO_PUBLIC_ADMOB_IOS_APP_ID=ca-app-pub-xxxxxxxx~xxxxxxxx
 *
 * Los Ad Unit IDs (banner, interstitial) van en el mismo `.env` — ver `.env.example`
 */
const appJson = require('./app.json');

/** @type {import('expo/config').ExpoConfig} */
module.exports = {
  expo: {
    ...appJson.expo,
    plugins: [
      ...(appJson.expo.plugins || []),
      [
        'react-native-google-mobile-ads',
        {
          androidAppId:
            process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID ??
            'ca-app-pub-3940256099942544~3347511713',
          iosAppId:
            process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID ??
            'ca-app-pub-3940256099942544~1458002511',
        },
      ],
    ],
  },
};
