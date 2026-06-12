// Interaktions-Review: Cartolina-Overlay, Noi-Dossier, Karten-Marker.
// Voraussetzung: npm run preview läuft. Aufruf: node scripts/interact.mjs

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = 'http://localhost:4173/';
const OUT = 'review';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);

// 1) Noi-Dossier öffnen (Carmen)
await page.locator('#noi').scrollIntoViewIfNeeded();
await page.waitForTimeout(1200);
await page.locator('[data-noi="carmen"]').click();
await page.waitForTimeout(1100);
await page.screenshot({ path: `${OUT}/i-dossier.png` });
console.log('shot i-dossier');
await page.keyboard.press('Escape');

// 2) Karten-Marker: Tag 1 anklicken
await page.locator('#rotta').scrollIntoViewIfNeeded();
await page.waitForTimeout(3000); // Karte + Tiles laden
const marker = page.locator('.map-marker[aria-label="Tag 4: La Morra"]');
if (await marker.count()) {
  await marker.click({ force: true });
  await page.waitForTimeout(800);
}
await page.screenshot({ path: `${OUT}/i-map.png` });
console.log('shot i-map');

// 3) Cartolina von Tag 3 öffnen (via Tageskarte)
await page.locator('#giorni').scrollIntoViewIfNeeded();
await page.waitForTimeout(1000);
await page.locator('.day-card[data-day="3"] .day-card__open').click({ force: true });
await page.waitForTimeout(1400);
await page.screenshot({ path: `${OUT}/i-cartolina.png` });
console.log('shot i-cartolina');
// Im Overlay scrollen für den Body-Teil
await page.locator('.dayview__panel').evaluate((el) => el.scrollTo(0, el.scrollHeight));
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/i-cartolina-body.png` });
console.log('shot i-cartolina-body');
// Pfeiltaste: nächster Tag
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/i-cartolina-next.png` });
console.log('shot i-cartolina-next');
await page.keyboard.press('Escape');

// 4) Easter Egg: 5× Zitrone
await page.locator('#footer').scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
for (let i = 0; i < 5; i++) await page.locator('.footer__lemon').click();
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/i-spritz.png` });
console.log('shot i-spritz');

await browser.close();
console.log('interact fertig');
