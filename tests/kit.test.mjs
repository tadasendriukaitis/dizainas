// Runs every Motion Kit recipe in a real browser. Usage: npm i --no-save playwright && node --test tests/kit.test.mjs
// Set CHROME=/path/to/chrome to use a browser you already have.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const { chromium } = require('playwright-core');
const url = 'file://' + encodeURI(fileURLToPath(new URL('../motion/kit/demo.html', import.meta.url)));
let browser;

describe('motion kit', { concurrency: 3 }, () => {

before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROME || undefined }); });
after(() => browser?.close());

async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  await page.goto(url);
  return page;
}
const scrollIn = async (page, sel, at = 0) => {
  await page.evaluate(([s, a]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo(0, scrollY + r.top + a * (r.height - innerHeight)); }, [sel, at]);
  await page.waitForTimeout(700);
};
const x = (page, sel) => page.evaluate((s) => new DOMMatrix(getComputedStyle(document.querySelector(s)).transform).m41, sel);

test('scroll: pinned stage, horizontal, stack, tone, count, reveal', async () => {
  const page = await open();
  await scrollIn(page, '.climb', .6);
  assert.equal(await page.evaluate(() => Math.round(document.querySelector('.climb .mk-stage').getBoundingClientRect().top)), 0, 'stage is pinned');
  assert.equal(await page.locator('.climb [data-mk-step].is-active').count(), 1, 'one step at a time');
  assert.equal(await page.evaluate(() => document.querySelector('.climb').dataset.mkAt), '2');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.mkTone), 'moss');
  const painted = await page.evaluate(() => { const c = document.querySelector('#wall'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v > 0); });
  assert.ok(painted, 'canvas frame drawn');

  await scrollIn(page, '.rail-sec', 0);
  const from = await x(page, '.mk-h-track');
  await scrollIn(page, '.rail-sec', 1);
  const to = await x(page, '.mk-h-track');
  assert.ok(from > -5 && to < -400, `track travels ${from} to ${to}`);
  const lastRight = await page.evaluate(() => document.querySelector('.mk-h-track > :last-child').getBoundingClientRect().right);
  assert.ok(lastRight <= 1281, 'last card fully reached: ' + lastRight);

  await scrollIn(page, '.stack', .75);
  assert.ok(await page.evaluate(() => +document.querySelector('.stack > div').style.getPropertyValue('--cover')) > .5, 'first card is covered');

  await scrollIn(page, '#ui', 1);
  await page.waitForTimeout(1100);
  assert.equal(await page.locator('.count').textContent(), '1,284');
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
  await page.waitForTimeout(300);
  assert.equal(await page.locator('[data-mk-reveal]:not(.is-in)').count(), 0, 'every reveal opened');
  assert.deepEqual(page.errors, []);
});

test('ui: menu, dialog, tabs, accordion, tooltip', async () => {
  const page = await open();
  await scrollIn(page, '#ui');
  await page.click('#menu');
  assert.equal(await page.getAttribute('#menu', 'aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await page.getAttribute('#menu', 'aria-expanded'), 'false');
  await page.focus('#menu');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Rename', 'keyboard opens on the first item');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Move to archive');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'menu');

  await page.click('[data-mk-open="#dlg"]');
  await page.waitForTimeout(50);
  const mid = await page.evaluate(() => +getComputedStyle(document.querySelector('#dlg')).opacity);
  assert.ok(mid < 1, 'dialog animates in: ' + mid);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dlg')).opacity), '1');
  await page.mouse.click(10, 10);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dlg')).display), 'none', 'click outside closes');

  await page.click('#tt2');
  await page.waitForTimeout(350);
  const [pill, tab] = await page.evaluate(() => ['.mk-pill', '#tt2'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; }));
  assert.deepEqual(pill, tab, 'pill sits on the tab');
  assert.ok(await page.isVisible('#t2') && !(await page.isVisible('#t1')));

  await page.locator('.acc button').first().click();
  await page.waitForTimeout(350);
  assert.ok(await page.evaluate(() => document.querySelector('.mk-acc-panel').offsetHeight) > 20);

  await page.hover('#copy');
  await page.waitForTimeout(600);
  assert.equal(await page.textContent('.mk-tip[data-open]'), 'Copy link');
  assert.deepEqual(page.errors, []);
});

test('ui: busy button, hold, toast, list, shake', async () => {
  const page = await open();
  await scrollIn(page, '#ui');
  const w = () => page.evaluate(() => document.querySelector('#save').offsetWidth);
  const w0 = await w();
  await page.click('#save');
  await page.waitForTimeout(400);
  assert.equal(await page.getAttribute('#save', 'data-state'), 'loading');
  assert.equal(await w(), w0, 'width is stable');
  await page.waitForTimeout(800);
  assert.equal(await page.getAttribute('#save', 'data-state'), 'done');
  await page.click('#fail');
  await page.waitForTimeout(900);
  assert.equal(await page.getAttribute('#fail', 'data-state'), 'error');

  await page.locator('#hold').hover();
  await page.mouse.down();
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(900);
  assert.equal(await page.locator('.mk-toast').count(), 0, 'a short press does nothing');
  await page.mouse.down();
  await page.waitForTimeout(1200);
  await page.mouse.up();
  assert.equal(await page.locator('.mk-toast').count(), 1, 'a full hold confirms');

  for (let i = 0; i < 5; i++) await page.click('#toast');
  await page.waitForTimeout(500);
  assert.ok(await page.locator('.mk-toast').count() <= 3, 'at most three toasts');
  const box = await page.locator('.mk-toast').last().boundingBox();
  const n = await page.locator('.mk-toast').count();
  await page.mouse.move(box.x + 40, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 220, box.y + 20, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.mk-toast').count(), n - 1, 'swipe dismisses one');

  const order = () => page.evaluate(() => [...document.querySelectorAll('#list li')].map((l) => l.firstChild.data.trim()));
  await page.click('#shuffle');
  await page.click('#shuffle');
  assert.deepEqual(await order(), ['Rope', 'Chalk', 'Shoes']);
  await page.waitForTimeout(300);
  await page.locator('#list button').first().click();
  await page.waitForTimeout(400);
  assert.deepEqual(await order(), ['Chalk', 'Shoes']);

  await page.click('#send');
  assert.equal(await page.getAttribute('#mail', 'aria-invalid'), 'true');
  assert.deepEqual(page.errors, []);
});

test('sheet: small pull springs back, long pull closes, can be caught while opening', async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await scrollIn(page, '#ui');
  const shown = () => page.evaluate(() => document.querySelector('#sheet').open);
  const drag = async (dist, pause) => {
    const b = await page.locator('.mk-handle').boundingBox();
    const px = b.x + b.width / 2, py = b.y + b.height / 2;
    await page.mouse.move(px, py);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) { await page.mouse.move(px, py + dist * i / 6); await page.waitForTimeout(pause); }
    await page.mouse.up();
  };
  await page.locator('[data-mk-open="#sheet"]').click();
  await page.waitForTimeout(600);
  await drag(30, 60);
  await page.waitForTimeout(500);
  assert.equal(await shown(), true, 'small slow pull stays');
  await drag(170, 60);
  assert.equal(await shown(), false, 'long pull closes');
  await page.waitForTimeout(400);
  await page.locator('[data-mk-open="#sheet"]').click();
  await page.waitForTimeout(120);
  await drag(20, 40);
  await page.waitForTimeout(500);
  assert.equal(await shown(), true);
  assert.equal(await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('#sheet')).transform).m42), 0, 'settles fully open');
  assert.deepEqual(page.errors, []);
});

test('sheet: long content opens at the top, handle in reach, scrolls inside', async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.evaluate(() => {
    const p = document.querySelector('#sheet .in p');
    for (let i = 0; i < 60; i++) p.before(Object.assign(document.createElement('p'), { textContent: 'Row ' + i }));
  });
  await page.locator('[data-mk-open="#sheet"]').click();
  await page.waitForTimeout(700);
  const at = await page.evaluate(() => {
    const box = document.querySelector('#sheet .in');
    return { top: box.scrollTop, sheet: document.querySelector('#sheet').scrollTop, handle: document.querySelector('.mk-handle').getBoundingClientRect().top, room: box.scrollHeight - box.clientHeight, focus: document.querySelector('#sheet').contains(document.activeElement) };
  });
  assert.equal(at.top, 0);
  assert.equal(at.sheet, 0);
  assert.ok(at.handle > 0 && at.handle < 400, 'handle at ' + at.handle);
  assert.ok(at.room > 500, 'content scrolls inside');
  assert.ok(at.focus, 'focus stays in the sheet');
  await page.evaluate(() => { const b = document.querySelector('#sheet .in'); b.scrollTop = b.scrollHeight; });
  assert.ok((await page.locator('#sheet [data-mk-close]').boundingBox()).y < 844, 'close button can be reached');
  assert.deepEqual(page.errors, []);
});

test('README markup alone: steps share one place, header sticks', async () => {
  const page = await open();
  const got = await page.evaluate(() => {
    MotionKit.destroy();
    document.body.innerHTML = '<header data-mk-header>H</header><section class="mk-runway" data-mk-scroll="pin"><div class="mk-stage"><div class="mk-steps"><div data-mk-step>First</div><div data-mk-step>Second</div><div data-mk-step>Third</div></div></div></section>';
    MotionKit.init();
    return { tops: [...document.querySelectorAll('[data-mk-step]')].map((s) => s.offsetTop), pos: getComputedStyle(document.querySelector('header')).position };
  });
  assert.equal(new Set(got.tops).size, 1, 'tops ' + got.tops);
  assert.equal(got.pos, 'sticky');
});

test('phone: no sideways page scroll, horizontal section is a swipe rail', async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  assert.equal(await page.evaluate(() => document.querySelector('.rail-sec').classList.contains('is-pinned')), false);
  assert.ok(await page.evaluate(() => { const s = document.querySelector('.mk-h-stage'); return s.scrollWidth > s.clientWidth + 200; }));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page fits the screen');
});

test('reduced motion: nothing hidden or travelling, everything reachable', async () => {
  const page = await open({ reducedMotion: 'reduce' });
  await scrollIn(page, '.stack', .8);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.stack article')).transform), 'none');
  assert.equal(await page.evaluate(() => document.querySelector('.rail-sec').classList.contains('is-pinned')), false);
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.manifesto .mk-w > span')].every((s) => s.style.opacity === '1' || s.style.opacity === '1.00')));
  await page.locator('[data-mk-open="#sheet"]').click();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#sheet')).opacity), '1');
  assert.deepEqual(page.errors, []);
});

test('without the script the whole page is readable', async () => {
  const page = await open({ javaScriptEnabled: false });
  const shot = await page.locator('h1').boundingBox();
  assert.ok(shot.height > 50);
  assert.equal(await page.locator('html.mk-on').count(), 0);
  const steps = await page.locator('[data-mk-step]').all();
  const boxes = await Promise.all(steps.map((s) => s.boundingBox()));
  boxes.slice(1).forEach((b, i) => assert.ok(b.y >= boxes[i].y + boxes[i].height, `step ${i + 1} is below step ${i}`));
  const runway = await page.locator('.mk-runway').boundingBox();
  assert.ok(runway.height < 1700, 'no empty runway: ' + runway.height);
});

test('destroy stops everything, init starts it again', async () => {
  const page = await open();
  await page.evaluate(() => { MotionKit.destroy(); document.querySelector('.mk-bar').style.removeProperty('--p'); scrollTo(0, 3000); });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.querySelector('.mk-bar').style.getPropertyValue('--p')), '');
  await page.evaluate(() => MotionKit.init());
  await page.waitForTimeout(200);
  assert.ok(await page.evaluate(() => +document.querySelector('.mk-bar').style.getPropertyValue('--p')) > 0);
  assert.equal(await page.locator('.mk-w .mk-w').count(), 0, 'text is not split twice');
  assert.deepEqual(page.errors, []);
});
});
