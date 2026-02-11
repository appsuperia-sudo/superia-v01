import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.superia.com2000',
  appName: 'SUPERIA',
  webDir: 'dist',
  version: '1.1.211',
  android: {
    versionCode: 211
  },
  plugins: {
    // @capgo/capacitor-social-login - Google OAuth Configuration
    // ⚠️ TODO: Jo doit remplacer ces valeurs par ses vrais Client IDs depuis Google Cloud Console
    // Voir guide: .ai-collab/docs/GOOGLE_CLOUD_CONSOLE_SETUP.md
    SocialLogin: {
      google: {
        // Web Client ID (pour fallback + testing)
        // Format: xxxxx.apps.googleusercontent.com
        webClientId: '228193344437-p5dn8sjbn7jml3vv4rsfadvqg5vr6360.apps.googleusercontent.com',

        // Scopes OAuth (ne pas modifier sans raison)
        scopes: [
          'email',
          'profile',
          'https://www.googleapis.com/auth/contacts.readonly'
        ]
      }
    }
  }
};

export default config;
