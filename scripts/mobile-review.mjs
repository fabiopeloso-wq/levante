// Mobile-Review: Sektionen + Overlays bei 390px und 360px, plus Overflow-Detektor.
// Voraussetzung: npm run preview läuft. Aufruf: node scripts/mobile-review.mjs

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = 'http://localhost:4173/';
const OUT = 'review/mobile';
mkdirSync(OUT, { recursive: true });

const SECTIONS = ['#hero', '#noi', '#rotta', '#giorni', '#regole', '#cucina', '#case', '#conto', '#valigia', '#footer'];

const browser = await chromium.launch();

async function overflowReport(page, label) {
  const report = await page.evaluate(() => {
    const docW = document.documentElement.clientWidth;
    const bad = [];
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 1 && (r.right > docW + 1 || r.left < -1)) {
        const cls = (el.className && typeof el.className === 'string') ? el.className.split(' ')[0] : el.tagName;
        if (!bad.some((b) => b.cls === cls)) bad.push({ cls, right: Math.round(r.right - docW), left: Math.round(r.left) });
      }
    });
    return { scrollW: document.documentElement.scrollWidth, docW, bad: bad.slice(0, 20) };
  });
  console.log(`[${label}] scrollWidth=${report.scrollW} clientWidth=${report.docW}`);
  for (const b of report.bad) console.log(`  overflow: .${b.cls} (right+${b.right}, left ${b.left})`);
}

async function run(label, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2200);
  await overflowReport(page, `${label}-top`);
  for (const sel of SECTIONS) {
    const el = sel === '#hero' ? null : page.locator(sel);
    if (el) {
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1100);
    }
    await page.screenshot({ path: `${OUT}/${label}-${sel.slice(1)}.png` });
  }
  await overflowReport(page, `${label}-bottom`);

  // Cartolina öffnen (Tag 2)
  await page.locator('#giorni').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.locator('.day-card[data-day="2"] .day-card__open').click({ force: true });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/${label}-cartolina-top.png` });
  await page.locator('.dayview__panel').evaluate((el) => el.scrollTo(0, el.scrollHeight * 0.45));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${label}-cartolina-mid.png` });
  await page.locator('.dayview__panel').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${label}-cartolina-foot.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  // Dossier öffnen (Fabio)
  await page.locator('#noi').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page.locator('[data-noi="fabio"]').click({ force: true });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT}/${label}-dossier.png` });

  await page.close();
}

await run('m390', { width: 390, height: 844 });
await run('m360', { width: 360, height: 780 });
await browser.close();
console.log('mobile review fertig');
