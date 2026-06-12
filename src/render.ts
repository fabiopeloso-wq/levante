// Daten-getriebene Renderer: UI entsteht vollständig aus src/data/*.json + trip.config.js

import { TRIP } from './trip.config.js';
import routeData from './data/route.json';
import itinerary from './data/itinerary.json';
import rules from './data/rules.json';
import cucina from './data/cucina.json';
import caseData from './data/case.json';
import { shortDate } from './utils';

export const STAY_ICONS: Record<string, string> = {
  casa: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" aria-hidden="true"><path d="M4.5 11 L12 4.5 L19.5 11 V19.5 H4.5 Z"/><path d="M3 21 Q7 19 12 21 T21 21" stroke-dasharray="0"/></svg>',
  bnb: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" aria-hidden="true"><circle cx="9.5" cy="13" r="2.4"/><circle cx="14.5" cy="13" r="2.4"/><circle cx="12" cy="17.2" r="2.4"/><path d="M12 10.5 V5.5 M12 5.5 C13.5 5.5 15 4.5 15.5 3 C13.5 3 12.3 3.8 12 5.5 Z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" aria-hidden="true"><path d="M4.5 11 L12 4.5 L19.5 11 V19.5 H4.5 Z"/><path d="M10 19.5 V14 H14 V19.5"/></svg>',
};

export const STAY_LABELS: Record<string, string> = {
  casa: 'Wohnung · Corniglia',
  bnb: 'B&B · La Morra',
  home: 'Daheim',
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function renderRouteStats() {
  const s = routeData.summary;
  const el = document.querySelector('[data-render="route-stats"]')!;
  const stat = (num: number, suffix: string, label: string) =>
    `<div class="route__stat will-reveal"><span class="route__stat-num"><span data-count="${num}">0</span><em>${suffix}</em></span><span class="route__stat-label">${label}</span></div>`;
  el.innerHTML =
    stat(s.totalKm, ' km', 'Gesamtstrecke') +
    stat(s.driveHours, ' h', 'Reine Fahrzeit') +
    stat(s.tollEur, ' €', 'Maut Italien') +
    stat(s.steps, '', 'Stufen der Lardarina');
}

export function renderRoutePanelDefault() {
  const el = document.querySelector('[data-render="route-panel"]')!;
  const s = routeData.summary;
  el.innerHTML = `
    <p class="route__panel-day mono">Der Bogen</p>
    <h3 class="route__panel-title">Erst das Meer, dann der Wein</h3>
    <div class="route__legs">
      <div class="route__leg route__leg--mare"><b>${esc(s.legOut.label)}</b><span>${s.legOut.km} km · ${esc(s.legOut.days)}</span></div>
      <div class="route__leg route__leg--vino"><b>${esc(s.legMid.label)}</b><span>${s.legMid.km} km · ${esc(s.legMid.days)}</span></div>
      <div class="route__leg route__leg--casa"><b>${esc(s.legBack.label)}</b><span>${s.legBack.km} km · ${esc(s.legBack.days)}</span></div>
    </div>
    <p class="route__panel-hint">Klick auf einen Marker für Etappe, Quartier und Highlights.</p>`;
}

export function renderRoutePanelDay(dayNum: number) {
  const d = itinerary.days.find((x) => x.day === dayNum);
  if (!d) return;
  const el = document.querySelector('[data-render="route-panel"]')!;
  el.innerHTML = `
    <p class="route__panel-day mono">Giorno ${String(d.day).padStart(2, '0')}/07 · ${shortDate(d.date)}</p>
    <h3 class="route__panel-title">${esc(d.title)}</h3>
    <p class="route__panel-route">${esc(d.route)}</p>
    <div class="route__panel-stats">
      ${d.km > 0 ? `<div><b>${d.km}</b><span>km</span></div>` : ''}
      <div><b>${esc(d.drive)}</b><span>${d.km > 0 ? 'Fahrzeit' : 'unterwegs'}</span></div>
      ${d.mezzo ? `<div><b>+</b><span>${esc(d.mezzo)}</span></div>` : ''}
    </div>
    <ul class="route__panel-high">${d.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
    <p class="route__panel-stay"><b>${STAY_LABELS[d.stay.type]}</b> — ${esc(d.stay.text)}</p>
    <button type="button" class="route__panel-open mono" data-open-day="${d.day}" aria-haspopup="dialog">
      <span>Cartolina ${String(d.day).padStart(2, '0')}</span>
      <span aria-hidden="true">+</span>
    </button>`;
}

export function renderDays() {
  const el = document.querySelector('[data-render="days"]')!;
  el.innerHTML = itinerary.days
    .map((d) => {
      const tone = d.day <= 3 ? ' day-card--mare' : d.day <= 6 ? ' day-card--vino' : ' day-card--casa';
      return `
      <article class="day-card${tone}" data-day="${d.day}">
        <div class="day-card__top">
          <span class="day-card__num">${String(d.day).padStart(2, '0')}<small>/07</small></span>
          <span class="day-card__date mono">${shortDate(d.date)}</span>
        </div>
        <h3 class="day-card__title">${esc(d.title)}</h3>
        <p class="day-card__route">${esc(d.route)}</p>
        <div class="day-card__stats">
          ${d.km > 0 ? `<span><b>${d.km}</b> km</span>` : ''}
          <span><b>${esc(d.drive)}</b></span>
          ${d.mezzo ? `<span>${esc(d.mezzo)}</span>` : ''}
        </div>
        <ul class="day-card__high">${d.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
        <div class="day-card__stay day-card__stay--${d.stay.type}">
          ${STAY_ICONS[d.stay.type]}
          <div><b>${STAY_LABELS[d.stay.type]}</b>${esc(d.stay.text)}</div>
        </div>
        <button type="button" class="day-card__open mono" aria-haspopup="dialog" aria-label="Cartolina für Tag ${d.day} öffnen">
          <span>Cartolina ${String(d.day).padStart(2, '0')}</span>
          <span class="day-card__open-icon" aria-hidden="true">+</span>
        </button>
      </article>`;
    })
    .join('');
}

export function renderRules() {
  const grid = document.querySelector('[data-render="rules"]')!;
  grid.innerHTML = rules.topics
    .map(
      (c) => `
      <article class="rule-card rule-card--${c.verdict} will-reveal">
        <span class="rule-card__code" aria-hidden="true">${esc(c.code)}</span>
        <h3 class="rule-card__name">${esc(c.name)}</h3>
        <p class="rule-card__verdict">${esc(c.verdictLabel)}</p>
        <dl class="rule-card__rows">
          ${c.rows.map((r) => `<div><dt>${esc(r.k)}</dt><dd>${esc(r.v)}</dd></div>`).join('')}
        </dl>
        <p class="rule-card__tip">${esc(c.tipp)}</p>
        <p class="rule-card__source mono">${esc(c.source)}</p>
      </article>`
    )
    .join('');

  const f = rules.focus;
  document.querySelector('[data-render="rules-focus"]')!.innerHTML = `
    <h3>${esc(f.title)}</h3>
    <p>${esc(f.intro)}</p>
    <div class="rules__focus-cols">
      <div class="rules__col--closed"><h4>Gesperrt / gibt es nicht</h4><ul>${f.closed.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>
      <div class="rules__col--open"><h4>Offen &amp; gut</h4><ul>${f.open.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>
    </div>
    <p class="rules__focus-cards">${esc(f.cards)}</p>
    <p class="rules__focus-map mono">${esc(f.map)} · ${esc(f.source)}</p>`;

  document.querySelector('[data-render="rules-galateo"]')!.innerHTML = rules.galateo
    .map(
      (r, i) => `
      <div class="lnt will-reveal">
        <span class="lnt__num">0${i + 1}</span>
        <h4 class="lnt__title">${esc(r.title)}</h4>
        <p class="lnt__text">${esc(r.text)}</p>
      </div>`
    )
    .join('');
}

export function renderCucina() {
  const el = document.querySelector('[data-render="cucina"]')!;
  el.innerHTML = `
    <div class="cucina__grid">
      <div class="cucina__regions">
        ${cucina.regions
          .map(
            (r) => `
        <div class="cucina__panel cucina__panel--${r.id} will-reveal">
          <p class="cucina__sub mono">${esc(r.sub)}</p>
          <h3>${esc(r.title)}</h3>
          <p class="cucina__intro">${esc(r.intro)}</p>
          <ul class="cucina__dishes">
            ${r.dishes
              .map(
                (d) => `
            <li>
              <div class="cucina__dish-head"><b>${esc(d.name)}</b><span class="mono">${esc(d.price)}</span></div>
              <p>${esc(d.what)}</p>
            </li>`
              )
              .join('')}
          </ul>
        </div>`
          )
          .join('')}
      </div>

      <div class="cucina__panel will-reveal">
        <h3>Kleine Weinschule</h3>
        <p class="cucina__intro">${esc(cucina.vini.intro)}</p>
        <div class="scroll-x"><table class="vini__table">
          <thead><tr><th>Wein</th><th>Was</th><th>Warum</th></tr></thead>
          <tbody>
            ${cucina.vini.rows.map((r) => `<tr><td class="mono-cell">${esc(r.name)}</td><td>${esc(r.type)}</td><td>${esc(r.note)}</td></tr>`).join('')}
          </tbody>
        </table></div>
      </div>

      <div class="cucina__row2">
        <div class="cucina__panel will-reveal">
          <h3>L'ora dell'aperitivo</h3>
          <p class="cucina__intro">${esc(cucina.aperitivo.intro)}</p>
          <div class="cucina__apero">
            ${cucina.aperitivo.facts.map((a) => `<div class="cucina__apero-item"><b>${esc(a.name)}</b><p>${esc(a.text)}</p></div>`).join('')}
          </div>
        </div>
        <div class="cucina__panel cucina__panel--tartufo will-reveal">
          <h3>${esc(cucina.tartufo.title)}</h3>
          <p>${esc(cucina.tartufo.text)}</p>
          <p class="cucina__source mono">${esc(cucina.tartufo.source)}</p>
        </div>
      </div>

      <div class="cucina__panel will-reveal">
        <h3>Die Adressen</h3>
        <div class="cucina__adressen">
          ${cucina.adressen
            .map(
              (a) => `
          <div class="adresse">
            <p class="adresse__place mono">${esc(a.place)}</p>
            <b>${esc(a.name)}</b>
            <p class="adresse__why">${esc(a.why)}</p>
            <p class="adresse__note mono">${esc(a.note)}</p>
          </div>`
            )
            .join('')}
        </div>
      </div>
    </div>`;
}

export function renderCase() {
  const el = document.querySelector('[data-render="case"]')!;
  el.innerHTML =
    caseData.stays
      .map(
        (s) => `
    <article class="casa-card casa-card--${s.id} will-reveal">
      <div class="casa-card__photos">
        ${s.images
          .map(
            (src, i) => `
        <figure class="casa-card__photo" style="--tilt:${(i - 1) * 2.2}deg">
          <img src="${import.meta.env.BASE_URL}${src}" alt="Foto der Unterkunft ${esc(s.title)}" loading="lazy"
               onerror="this.closest('.casa-card__photo').classList.add('is-empty')" />
          <span class="casa-card__photo-fallback mono" aria-hidden="true">Foto ${i + 1}</span>
        </figure>`
          )
          .join('')}
      </div>
      <div class="casa-card__body">
        <p class="casa-card__region mono">${esc(s.region)} · ${esc(s.nights)}</p>
        <h3 class="casa-card__title">${esc(s.title)}</h3>
        <p class="casa-card__host">Gastgeberin: <b>${esc(s.host)}</b> · ${esc(s.address)}</p>
        <p class="casa-card__times mono">${esc(s.checkin)} · ${esc(s.checkout)}</p>
        <dl class="casa-card__facts">
          ${s.facts.map((f) => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}
        </dl>
        <p class="casa-card__note">${esc(s.note)}</p>
      </div>
    </article>`
      )
      .join('') +
    `<p class="case__hint mono will-reveal">${esc(caseData.fotoHinweis)}</p>`;
}

export function renderHero() {
  document.querySelector('.hero__subline')!.textContent = TRIP.subline;
}
