import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wizardinghouses.chronicles',
  appName: '영국 마법 명가 연대기',
  webDir: 'dist',
  android: {
    backgroundColor: '#0e1116',
    allowMixedContent: false,
  },
};

export default config;
