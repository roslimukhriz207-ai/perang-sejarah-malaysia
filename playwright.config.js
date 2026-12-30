// Ujian automatik permainan. Jalankan dengan: npm test
'use strict';
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'ujian',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 1 : 4, // pelayan GitHub hanya mampu melukis satu permainan pada satu masa; ujian dibahagi kepada beberapa pelayan
  timeout: 300000, // pelayan ujian GitHub jauh lebih perlahan daripada komputer biasa, dan ada yang dua kali lebih perlahan daripada yang lain
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost/',
    viewport: { width: 960, height: 540 },
    // WebGL melalui perisian (tiada kad grafik di pelayan ujian)
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }
  }
});
