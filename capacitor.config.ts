/**
 * Capacitor-ready packaging configuration for Bests (Orbit Spin).
 *
 * This project is prepared as a Vite web app (`webDir: 'dist'`) so it can be
 * wrapped later into native Android, iOS, or desktop shells using Capacitor
 * without changing the app codebase. No native binaries (.apk / .ipa / .exe)
 * have been built in this environment.
 *
 * Future steps when ready to package:
 *   1. npm install @capacitor/core @capacitor/cli
 *   2. npm install @capacitor/android @capacitor/ios
 *   3. npm run build
 *   4. npx cap add android / npx cap add ios
 *   5. npx cap sync && npx cap open android / ios
 */
export interface CapacitorConfigShape {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime?: boolean;
  server?: {
    androidScheme: 'https' | 'http';
  };
  backgroundColor?: string;
}

const config: CapacitorConfigShape = {
  appId: 'app.bests.spinwheel',
  appName: 'Bests',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  backgroundColor: '#07090f',
};

export default config;
