import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'msedge' });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
await page.goto('https://www.loverbook.org/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
await page.screenshot({ path: 'C:/Users/imphr/WorkBuddy/spaces/2026_12_22_04-47-48/shot_lb_nuxt_home.png' });
console.log('home title:', await page.title(), '| books:', await page.locator('.lb-book-card').count());
await page.locator('.lb-book-card').first().click();
await page.waitForTimeout(3500);
console.log('detail url:', page.url(), '| chapters:', await page.locator('.lb-chapter-list a').count());
await page.screenshot({ path: 'C:/Users/imphr/WorkBuddy/spaces/2026_12_22_04-47-48/shot_lb_nuxt_detail.png' });
const ch = page.locator('.lb-chapter-list a').first();
if (await ch.count()) {
  await ch.click();
  await page.waitForTimeout(4500);
  console.log('reader url:', page.url(), '| paragraphs:', await page.locator('.lb-reader-body p').count());
  await page.screenshot({ path: 'C:/Users/imphr/WorkBuddy/spaces/2026_12_22_04-47-48/shot_lb_nuxt_reader.png' });
}
await page.goto('https://www.loverbook.org/search?q=%E9%81%93%E5%BE%B7', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
console.log('search results:', await page.locator('.lb-book-card').count());
await page.screenshot({ path: 'C:/Users/imphr/WorkBuddy/spaces/2026_12_22_04-47-48/shot_lb_nuxt_search.png' });
console.log('JS errors:', errors.length ? errors.slice(0, 5) : 'none');
await browser.close();
