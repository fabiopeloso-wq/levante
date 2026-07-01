// Valigia: Persönliche Packlisten (Fabio / Carmen / Gemeinsam) mit Tabs,
// Checkboxen mit localStorage-Persistenz (Namespace levante:),
// Fortschritt pro Kategorie + total, zweistufiger Reset.

import packing from './data/packing.json';

const KEY = 'levante:valigia.v2';

interface PackingCategory {
  id: string;
  name: string;
  items: { id: string; label: string }[];
}

interface PackingPerson {
  id: string;
  name: string;
  subtitle: string;
  categories: PackingCategory[];
}

function load(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function save(state: Record<string, boolean>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* localStorage gesperrt — Häkchen gelten dann nur für die Session */
  }
}

function renderCategories(person: PackingPerson | { id: string; categories: PackingCategory[] }, state: Record<string, boolean>): string {
  return person.categories.map((cat) => `
    <section class="pack-cat will-reveal" data-cat="${person.id}-${cat.id}">
      <div class="pack-cat__head">
        <h3 class="pack-cat__name">${cat.name}</h3>
        <span class="pack-cat__count" data-cat-count>0/${cat.items.length}</span>
      </div>
      <div class="progress"><i data-cat-bar></i></div>
      <div class="pack-cat__items">
        ${cat.items.map((it) => {
          const id = `${person.id}-${cat.id}-${it.id}`;
          return `
            <label class="pack-item">
              <input type="checkbox" data-pk="${id}" ${state[id] ? 'checked' : ''} />
              <span class="pack-item__box" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2 6.5 L5 9.5 L10 2.5"/></svg></span>
              <span class="pack-item__label">${it.label}</span>
            </label>`;
        }).join('')}
      </div>
    </section>`).join('');
}

export function initPacking() {
  const wrap = document.querySelector('[data-render="packing"]')!;
  const state = load();

  const tabs: { id: string; name: string; subtitle: string; categories: PackingCategory[] }[] = [
    ...packing.persons.map((p) => ({ id: p.id, name: p.name, subtitle: p.subtitle, categories: p.categories })),
    { id: packing.shared.id, name: packing.shared.name, subtitle: packing.shared.subtitle, categories: packing.shared.categories }
  ];

  wrap.innerHTML = `
    <div class="packing__bar will-reveal">
      <div class="packing__total">
        <div class="packing__total-label"><span>Gesamtfortschritt</span><b data-pk-total>0/0</b></div>
        <div class="progress"><i data-pk-totalbar></i></div>
      </div>
      <button type="button" class="packing__reset" data-pk-reset>Alles zurücksetzen</button>
    </div>
    <div class="packing__tabs" role="tablist" aria-label="Packliste wählen">
      ${tabs.map((tab, i) => `
        <button type="button" role="tab" class="packing__tab${i === 0 ? ' is-active' : ''}"
          aria-selected="${i === 0}" data-pk-tab="${tab.id}"
          id="pk-tab-${tab.id}" aria-controls="pk-panel-${tab.id}">
          <span class="packing__tab-name">${tab.name}</span>
          <span class="packing__tab-sub">${tab.subtitle}</span>
          <span class="packing__tab-badge" data-tab-badge="${tab.id}">0/0</span>
        </button>`).join('')}
    </div>
    ${tabs.map((tab, i) => `
      <div class="packing__panel${i === 0 ? ' is-active' : ''}" role="tabpanel"
        id="pk-panel-${tab.id}" aria-labelledby="pk-tab-${tab.id}" ${i !== 0 ? 'hidden' : ''}>
        <div class="packing__cols">
          ${renderCategories(tab, state)}
        </div>
      </div>`).join('')}
    <p class="packing__note">${packing.note}</p>`;

  const totalEl = wrap.querySelector('[data-pk-total]')!;
  const totalBar = wrap.querySelector<HTMLElement>('[data-pk-totalbar]')!;

  // Tab switching
  wrap.querySelectorAll<HTMLButtonElement>('[data-pk-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wrap.querySelectorAll('[role="tab"]').forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      wrap.querySelectorAll('[role="tabpanel"]').forEach((p) => {
        p.classList.remove('is-active');
        (p as HTMLElement).hidden = true;
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      const panel = wrap.querySelector(`#pk-panel-${btn.dataset.pkTab}`) as HTMLElement;
      panel.classList.add('is-active');
      panel.hidden = false;
    });
  });

  function refresh() {
    let totalDone = 0;
    let totalAll = 0;

    // Per-tab badge
    tabs.forEach((tab) => {
      const panel = wrap.querySelector(`#pk-panel-${tab.id}`);
      if (!panel) return;
      let tabDone = 0;
      let tabAll = 0;

      panel.querySelectorAll<HTMLElement>('.pack-cat').forEach((catEl) => {
        const boxes = catEl.querySelectorAll<HTMLInputElement>('input[data-pk]');
        const checked = [...boxes].filter((b) => b.checked).length;
        catEl.querySelector('[data-cat-count]')!.textContent = `${checked}/${boxes.length}`;
        catEl.querySelector<HTMLElement>('[data-cat-bar]')!.style.setProperty('--p', String(boxes.length ? checked / boxes.length : 0));
        tabDone += checked;
        tabAll += boxes.length;
      });

      const badge = wrap.querySelector(`[data-tab-badge="${tab.id}"]`);
      if (badge) badge.textContent = `${tabDone}/${tabAll}`;

      totalDone += tabDone;
      totalAll += tabAll;
    });

    totalEl.textContent = `${totalDone}/${totalAll}`;
    totalBar.style.setProperty('--p', String(totalAll ? totalDone / totalAll : 0));
  }

  wrap.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.matches('input[data-pk]')) return;
    state[input.dataset.pk!] = input.checked;
    if (!input.checked) delete state[input.dataset.pk!];
    save(state);
    refresh();
  });

  // Reset: erster Klick scharfstellen, zweiter Klick löscht
  const reset = wrap.querySelector<HTMLButtonElement>('[data-pk-reset]')!;
  let armed = false;
  let disarm = 0;
  reset.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      reset.textContent = 'Sicher? Nochmals klicken';
      reset.classList.add('is-armed');
      disarm = window.setTimeout(() => {
        armed = false;
        reset.textContent = 'Alles zurücksetzen';
        reset.classList.remove('is-armed');
      }, 3000);
      return;
    }
    window.clearTimeout(disarm);
    armed = false;
    reset.textContent = 'Alles zurücksetzen';
    reset.classList.remove('is-armed');
    Object.keys(state).forEach((k) => delete state[k]);
    save(state);
    wrap.querySelectorAll<HTMLInputElement>('input[data-pk]').forEach((b) => (b.checked = false));
    refresh();
  });

  refresh();
}
