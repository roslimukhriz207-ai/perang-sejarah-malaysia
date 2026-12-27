// Ujian automatik permainan. Jalankan dengan: npm test
'use strict';
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'ujian',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4, // pelayan GitHub tidak mampu melukis empat permainan serentak
  timeout: 180000, // pelayan ujian GitHub jauh lebih perlahan daripada komputer biasa
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost/',
    viewport: { width: 960, height: 540 },
    // WebGL melalui perisian (tiada kad grafik di pelayan ujian)
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }
  }
});
