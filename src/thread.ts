// Der Faden (Signature-Element): durchgehende gestrichelte Routenlinie am linken
// Rand, zeichnet sich beim Scrollen — die Ticks sind CAI-Wegmarken (weiss-rot-weiss)
// wie am Sentiero Azzurro. Dazu die Höhen-HUD unten rechts: Scrollposition =
// Position auf der Reise (Tag + Meter über Meer aus itinerary.json).

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import itinerary from './data/itinerary.json';
import { TRIP } from './trip.config.js';
import { prefersReducedMotion } from './utils';

const TICKS: { selector: string; label: string; mare?: boolean }[] = [
  { selector: '#noi', label: '2 Herzen' },
  { selector: '#rotta', label: '1300 km' },
  { selector: '#giorni', label: '7 Tage' },
  { selector: '#regole', label: 'ZTL = Nein' },
  { selector: '#cucina', label: 'Pesto & Tajarin', mare: true },
  { selector: '#case', label: '2 Schlüssel' },
  { selector: '#conto', label: 'EUR · Il Conto' },
  { selector: '#valigia', label: '382 Stufen', mare: true },
  { selector: '#footer', label: '44.12° N — Ziel' },
];

export function initThread() {
  const journey = document.querySelector<HTMLElement>('.journey')!;
  const thread = journey.querySelector<HTMLElement>('.thread')!;
  const svg = thread.querySelector<SVGSVGElement>('.thread__svg')!;
  const path = svg.querySelector<SVGPathElement>('.thread__path')!;
  const ticksWrap = thread.querySelector<HTMLElement>('.thread__ticks')!;
  const reduced = prefersReducedMotion();

  // Gradient-Def für den Strich (CSS referenziert url(#threadGrad)).
  // userSpaceOnUse zwingend: die Linie hat Breite 0 → objectBoundingBox wäre degeneriert.
  svg.innerHTML =
    `<defs><linearGradient id="threadGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000">
      <stop offset="0" stop-color="#1F6F8E"/><stop offset="0.45" stop-color="#C24E2C"/><stop offset="1" stop-color="#7C2D3E"/>
    </linearGradient></defs>` + svg.innerHTML;
  const pathEl = svg.querySelector<SVGPathElement>('.thread__path') ?? path;
  const gradEl = svg.querySelector<SVGLinearGradientElement>('#threadGrad')!;

  let H = 0;
  function layout() {
    H = journey.scrollHeight;
    svg.setAttribute('viewBox', `0 0 2 ${H}`);
    gradEl.setAttribute('y2', String(H));
    pathEl.setAttribute('d', `M1 0 V ${reduced ? H : 0}`);
    ticksWrap.innerHTML = '';
    const journeyTop = journey.getBoundingClientRect().top + window.scrollY;
    for (const t of TICKS) {
      const sec = document.querySelector<HTMLElement>(t.selector);
      if (!sec) continue;
      const y = sec.getBoundingClientRect().top + window.scrollY - journeyTop + 120;
      const el = document.createElement('div');
      el.className = 'thread__tick' + (t.mare ? ' thread__tick--mare' : '');
      el.style.top = `${y}px`;
      el.textContent = t.label;
      ticksWrap.appendChild(el);
    }
  }
  layout();
  let rt = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(rt);
    rt = window.setTimeout(layout, 200);
  });
  // Pin-Spacer und Webfonts verschieben das Layout nach dem Init → neu messen
  window.addEventListener('load', layout);
  ScrollTrigger.addEventListener('refresh', layout);

  if (!reduced) {
    ScrollTrigger.create({
      trigger: journey,
      start: 'top 80%',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: (self) => {
        pathEl.setAttribute('d', `M1 0 V ${Math.round(H * self.progress)}`);
      },
    });
  }

  initHud();
}

function initHud() {
  const hud = document.querySelector<HTMLElement>('[data-hud]')!;
  const dayEl = hud.querySelector('[data-hud-day]')!;
  const altEl = hud.querySelector('[data-hud-alt]')!;
  const days = itinerary.days;
  const startAlt = TRIP.origin.alt;

  function update() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    hud.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.7);
    // Scroll-Fortschritt → Reisetag → Höhe über Meer (stückweise linear zwischen Etappenzielen)
    const f = p * days.length;
    const i = Math.min(days.length - 1, Math.floor(f));
    const frac = f - i;
    const prevAlt = i === 0 ? startAlt : days[i - 1].alt;
    const alt = prevAlt + (days[i].alt - prevAlt) * frac;
    dayEl.textContent = `Giorno ${String(Math.min(7, i + 1)).padStart(2, '0')}/07`;
    altEl.textContent = `${Math.round(alt)} m ü. M.`;
  }

  let queued = false;
  window.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        update();
      });
    },
    { passive: true }
  );
  update();
}
