import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests', testMatch:'**/*.spec.ts', workers:1,
  use: {
    locale:'pt-BR',
    baseURL:'http://localhost:7777',
    viewport:{width:1440,height:900},
    channel:process.env.MILKDROP_CHROME_CHANNEL || undefined,
    launchOptions:{args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-fake-device-for-media-stream']},
  },
});
