// LEVANTE — Einstiegspunkt. Reihenfolge: Daten rendern → Motion-Layer → Karte lazy.

import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import './styles/base.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/tools.css';
import './styles/dayview.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { renderHero, renderRouteStats, renderRoutePanelDefault, renderDays, renderRules, renderCucina, renderCase } from './render';
import { initDayView } from './dayview';
import { initNoi } from './noi';
import { initBudget } from './budget';
import { initPacking } from './packing';
import { initCountdown } from './countdown';
import { initMapLazy } from './map';
import { initThread } from './thread';
import { Mare } from './mare';
import { prefersReducedMotion, chf } from './utils';

gsap.registerPlugin(ScrollTrigger);
const reduced = prefersReducedMotion();
const DAYS = 7;

// ---------- 1 · Inhalte aus den Daten rendern ----------
renderHero();
initNoi();
renderRouteStats();
renderRoutePanelDefault();
renderDays();
renderRules();
renderCucina();
renderCase();
initBudget();
initPacking();
initCountdown();
initDayView();

// ---------- 2 · Smooth Scrolling (Lenis) + ScrollTrigger-Brücke ----------
if (!reduced) {
  const lenis = new Lenis({ duration: 1.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // Cartolina offen → Seite hinter dem Overlay einfrieren
  window.addEventListener('levante:lock', () => lenis.stop());
  window.addEventListener('levante:unlock', () => lenis.start());
}

// ---------- 3 · Canvas-Meer ----------
new Mare(document.querySelector<HTMLCanvasElement>('.hero__sky')!);

// ---------- 4 · Reveals & Hero-Choreografie ----------
if (reduced) {
  gsap.set('.will-reveal', { opacity: 1, y: 0 });
} else {
  // Hero: ein orchestrierter Moment beim Laden
  gsap
    .timeline({ defaults: { ease: 'power3.out' } })
    .from('.hero__kicker', { opacity: 0, y: 14, duration: 0.7 }, 0.15)
    .from('.hero__title', { opacity: 0, y: 34, duration: 1.1 }, 0.3)
    .from('.hero__subline', { opacity: 0, y: 14, duration: 0.7 }, 0.7)
    .from('.hero__countdown', { opacity: 0, y: 18, duration: 0.7 }, 0.9)
    .from('.hero__cd-label', { opacity: 0, duration: 0.6 }, 1.1)
    .from('.hero__scrollhint', { opacity: 0, duration: 0.8 }, 1.3);

  // Küsten-Silhouetten: leichte Parallaxe beim Wegscrollen
  gsap.to('.hero__head--far', { yPercent: 26, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__head--mid', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__content', { yPercent: -10, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 35%', scrub: true } });

  // Sektions-Header sanft rein
  document.querySelectorAll<HTMLElement>('.section .section__eyebrow, .section .section__title, .section .section__lead').forEach((el) => {
    gsap.from(el, { opacity: 0, y: 24, duration: 0.85, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // Generische Karten-Reveals
  gsap.utils.toArray<HTMLElement>('.will-reveal').forEach((el, i) => {
    gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: (i % 4) * 0.06, scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
}

// ---------- 5 · Route-Stats-Counter ----------
document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
  const target = parseFloat(el.dataset.count!);
  if (reduced) {
    el.textContent = chf(target);
    return;
  }
  const obj = { v: 0 };
  ScrollTrigger.create({
    trigger: el,
    start: 'top 88%',
    once: true,
    onEnter: () =>
      gsap.to(obj, {
        v: target,
        duration: 1.6,
        ease: 'power2.out',
        onUpdate: () => (el.textContent = chf(Math.round(obj.v))),
      }),
  });
});

// ---------- 6 · 7-Tage-Band: horizontal auf Desktop ----------
const mm = gsap.matchMedia();
mm.add('(min-width: 1025px) and (prefers-reduced-motion: no-preference)', () => {
  const track = document.querySelector<HTMLElement>('.days__track')!;
  const progressEl = document.querySelector<HTMLElement>('[data-days-progress]')!;
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const tween = gsap.to(track, {
    x: () => -dist(),
    ease: 'none',
    scrollTrigger: {
      trigger: '#giorni',
      start: 'top top',
      end: () => '+=' + dist(),
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const day = Math.min(DAYS, Math.max(1, Math.round(self.progress * (DAYS - 1)) + 1));
        progressEl.textContent = `GIORNO ${String(day).padStart(2, '0')}/0${DAYS}`;
      },
    },
  });
  return () => {
    tween.scrollTrigger?.kill();
    tween.kill();
  };
});

// ---------- 7 · Faden + HUD, Karte lazy ----------
initThread();
initMapLazy();

// ---------- 8 · Easter Egg: 5× Zitrone → L'ora dell'aperitivo ----------
const lemon = document.querySelector<HTMLButtonElement>('.footer__lemon')!;
const toast = document.createElement('p');
toast.className = 'footer__toast';
toast.setAttribute('aria-live', 'polite');
lemon.insertAdjacentElement('afterend', toast);
const glow = document.createElement('div');
glow.className = 'spritzlight';
glow.setAttribute('aria-hidden', 'true');
document.body.appendChild(glow);
let clicks = 0;
lemon.addEventListener('click', () => {
  clicks++;
  if (clicks >= 5) {
    document.querySelector('.footer')!.classList.add('footer--spritz');
    toast.textContent = "L'ora dell'aperitivo — Salute, Carmen & Fabio!";
    if (!reduced) {
      gsap.fromTo(lemon, { rotate: 0 }, { rotate: -360, duration: 1.2, ease: 'power2.inOut' });
      gsap.fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 0.6, yoyo: true, repeat: 1, ease: 'power1.inOut' });
    }
    clicks = 0;
  } else if (clicks >= 2) {
    toast.textContent = `${'🍋'.repeat(clicks)} …`;
  }
});

// ---------- 9 · Nachjustieren, wenn Fonts/Layout fertig sind ----------
window.addEventListener('load', () => ScrollTrigger.refresh());
