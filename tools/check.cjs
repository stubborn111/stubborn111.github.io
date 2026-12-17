const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { works, education, internships } = require('../src/research.json');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
// Simulate the public origin and counter without generating real page views.
async function checkPublicViews(browser) {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 320, height: 740 } });
  const requests = [];
  let scenario = 'success';
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('https://example.org/**', route => {
    const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    return route.fulfill({path: path.join(__dirname, '..', name)});
  });
  await page.route('https://countapi.mileshilliard.com/**', async route => {
    const action = new URL(route.request().url()).pathname.split('/')[3];
    requests.push(action);
    assert.equal(route.request().headers().referer, undefined);
    const headers = { 'Access-Control-Allow-Origin': '*' };
    if (scenario === 'success') {
      await pending;
      return route.fulfill({ headers, json: { value: '1234567' } });
    }
    if (scenario === 'offline') return route.abort();
    if (action === 'hit') return route.fulfill({ headers, status: 503 });
    return route.fulfill({ headers, json: { value: 1234568 } });
  });
  await page.goto('https://example.org/#news');
  assert.equal(await page.isVisible('.view-count'), true);
  assert.equal(await page.innerText('.view-count strong'), '…');
  release();
  await page.locator('.view-count strong', { hasText: '1,234,567' }).waitFor();
  assert.equal(await page.innerText('.view-label'), 'Page views');
  await page.click('nav a[href="#publications"]');
  await page.click('[data-filter=selected]');
  assert.deepEqual(requests, ['hit']);
  assert.equal(await page.evaluate(()=> document.body.scrollWidth), 320);
  scenario = 'fallback';
  await page.reload({ waitUntil: 'networkidle' });
  assert.deepEqual(requests, ['hit', 'hit', 'get']);
  assert.equal(await page.innerText('.view-count strong'), '1,234,568');
  scenario = 'offline';
  await page.reload({ waitUntil: 'networkidle' });
  assert.deepEqual(requests.slice(3), ['hit', 'get']);
  assert.equal(await page.isVisible('.view-count'), true);
  assert.equal(await page.innerText('.view-count strong'), '—');
  await page.close();
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const errors = [];
  async function visit(opts = {}) {
    const page = await browser.newPage(opts);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('requestfailed', (req) => errors.push(req.url() + ' ' + req.failure().errorText));
    await page.goto(url);
    return page;
  }
  try {
    const p = await visit({ viewport: { width: 1240, height: 830 } });
    await p.waitForFunction(() => !document.getAnimations().length);
    assert.equal(await p.innerText('.view-label'), 'Local views');
    assert.equal(await p.innerText('.view-count strong'), '1');
    await p.mouse.move(600, 280);
    await p.mouse.wheel(0, 160);
    await p.waitForFunction(() => Math.abs(scrollY - document.querySelector('#cover').offsetHeight) < 2);
    await p.click('nav a[href="#publications"]');
    assert.equal(await p.locator('.work:visible').count(), 12);
    assert.equal(await p.getAttribute('[data-filter=all]', 'aria-pressed'), 'true');
    assert.equal(await p.locator('video, #honors, .contact a[href$=".pdf"]').count(), 0);
    assert.equal(await p.locator('#education li').count(), education.length);
    assert.equal(await p.locator('#internships li').count(), internships.length);
    assert.equal(await p.locator('.experience li:has(img)').count(), education.length + internships.length);
    const roles = p.locator('#internships li');
    assert.match(await roles.nth(0).textContent(), /AGIBOT.*Research Intern · Embodied Foundation Models.*Dec 2026 – Present/s);
    assert.match(await roles.nth(1).textContent(), /Spirit AI.*Aug 2026 – Dec 2026/s);
    assert.equal(await roles.nth(2).locator('h3').innerText(), 'Lightwheel AI');
    assert.deepEqual(await p.locator('.work').evaluateAll(els => els.map(x => x.id)), works.map(x => x.id));
    assert.deepEqual(await p.locator('.work.selected').evaluateAll(els => els.map(x => x.id)),
      works.filter(x=>x.selected).map(x=>x.id));
    assert.equal(await p.locator('.contact a[href*=xiaohongshu]').innerText(), 'Rednote');
    assert.equal(await p.locator('.contact a').count(), 4);
    assert.equal(await p.locator('.contact a[href*="odIwwS0AAAAJ"]').count(), 1);
    assert.equal(await p.locator('.contact a[href*="62010f50000000001000d7f7"]').count(), 1);
    assert.equal(await p.locator('.intern-notes').count(), 3);
    assert.equal(await p.locator('.intern-notes p').count(), 6);
    assert.equal(await p.locator('.intern-notes a').count(), 6);
    assert.equal(await p.locator('.intern-notes .person').count(), 15);
    assert.equal(await p.locator('.legend').getByText('† Corresponding author').count(), 1);
    for (const work of works) {
      const marked = await p.locator('#' + work.id + ' .byline-name').evaluateAll(nodes =>
        nodes.filter(n => n.textContent.includes('†')).map(n => n.textContent.replace(/[*†]/g, ''))
      );
      assert.deepEqual(marked, work.corresponding || []);
    }
    const images = p.locator('.work img, .org-marks img');
    assert.equal(await p.locator('.work img').count(), works.length);
    await images.evaluateAll(els => Promise.all(els.map(img => {img.loading='eager';return img.decode()})));
    await p.click('[data-filter=selected]');
    assert.equal(await p.locator('.work:visible').count(), works.filter((work) => work.selected).length);
    await p.click('[data-filter=all]');
    assert.equal(await p.locator('.work:visible').count(), works.length);
    const theme = await p.getAttribute('html', 'data-theme');
    await p.click('.mast .theme');
    assert.equal(await p.innerText('.view-count strong'), '1');
    await p.reload();
    assert.equal(await p.innerText('.view-count strong'), '2');
    assert.notEqual(await p.getAttribute('html', 'data-theme'), theme);
    await p.goto(url + '#openwam');
    await p.locator('#openwam').waitFor({ state: 'visible' });
    await p.click('nav a[href="#news"]');
    assert.equal(await p.locator('#news li').count(), 1);
    assert.equal(await p.getAttribute('#news time', 'datetime'), '2026-12-17');
    await p.click('.brand');
    await p.waitForFunction(() => window.scrollY === 0);
    const m = await visit({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    assert.equal(await m.evaluate(() => document.getAnimations().length), 0);
    const c = await m.context().newCDPSession(m);
    for (let i = 0; i <= 13; i++) {
      await c.send('Input.dispatchTouchEvent', {
        type: !i ? 'touchStart' : i === 13 ? 'touchEnd' : 'touchMove',
        touchPoints: i === 13 ? [] : [{ x: 187, y: 650 - 25 * i }],
      });
    }
    await m.waitForFunction(() => Math.abs(scrollY - document.querySelector('#cover').offsetHeight) < 2);
    await m.click('nav a[href="#publications"]');
    await m.click('[data-filter=all]');
    for (const width of [320, 375, 430, 600, 660, 768, 980, 1440]) {
      await m.setViewportSize({ width, height: 804 });
      assert.equal(await m.evaluate(() => document.body.scrollWidth), width);
    }
    await checkPublicViews(browser);
    assert.deepEqual(errors, []);
    console.log('Desktop, mobile, deep links, filters, teasers, contacts, theme, and counter checks passed.');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
