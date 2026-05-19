const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const screenshotsDir = path.join(__dirname, 'screenshots');
if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir);

const tabs = [
  { name: 'Dashboard',  path: '/' },
  { name: 'Inventory',  path: '/inventory' },
  { name: 'Orders',     path: '/orders' },
  { name: 'Restocking', path: '/restocking' },
  { name: 'Demand',     path: '/demand' },
  { name: 'Finance',    path: '/finance' },
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });

  const results = [];

  for (const tab of tabs) {
    try {
      const url = `http://localhost:3000${tab.path}`;
      await page.goto(url, { waitUntil: 'networkidle', timeout: 10000 });
      await page.waitForTimeout(500);
      const screenshotPath = path.join(screenshotsDir, `${tab.name.toLowerCase()}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: false });
      const title = await page.title();
      results.push({ tab: tab.name, status: 'PASS', url, title });
      console.log(`PASS  ${tab.name} (${url})`);
    } catch (err) {
      results.push({ tab: tab.name, status: 'FAIL', error: err.message });
      console.log(`FAIL  ${tab.name}: ${err.message}`);
    }
  }

  await browser.close();

  console.log('\n=== Summary ===');
  const passed = results.filter(r => r.status === 'PASS').length;
  console.log(`${passed}/${results.length} tabs loaded successfully`);
  console.log(`Screenshots saved to: ${screenshotsDir}`);
  process.exit(passed === results.length ? 0 : 1);
})();
