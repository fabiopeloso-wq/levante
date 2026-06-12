// Interaktive Karte: MapLibre GL + CARTO voyager (keyless, Attribution korrekt) —
// helle Karte zur hellen Site. Lazy geladen, sobald die Sektion in die Nähe
// scrollt. Die drei Etappen zeichnen sich nacheinander animiert.

import routeData from './data/route.json';
import geometry from './data/geometry.json';
import { renderRoutePanelDay, renderRoutePanelDefault } from './render';
import { prefersReducedMotion } from './utils';

const STYLE_URL = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

const LEG_COLORS: Record<string, string> = {
  out: '#1F6F8E', // ans Meer
  mid: '#7C2D3E', // vom Meer in den Wein
  back: '#C2841F', // heim
};

export function initMapLazy() {
  const container = document.querySelector<HTMLElement>('[data-map]')!;
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        io.disconnect();
        void initMap(container);
      }
    },
    { rootMargin: '600px 0px' }
  );
  io.observe(container);
}

async function initMap(container: HTMLElement) {
  const maplibregl = (await import('maplibre-gl')).default;
  await import('maplibre-gl/dist/maplibre-gl.css');
  const reduced = prefersReducedMotion();

  const map = new maplibregl.Map({
    container,
    style: STYLE_URL,
    bounds: [
      [6.9, 43.85],
      [10.4, 47.65],
    ],
    fitBoundsOptions: { padding: 46 },
    attributionControl: { compact: true },
    cooperativeGestures: true,
    dragRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

  const lineFeature = (coords: number[][]) => ({
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'LineString' as const, coordinates: coords },
  });

  map.on('load', () => {
    container.classList.add('is-ready');

    const legs: [string, number[][]][] = [
      ['out', geometry.out],
      ['mid', geometry.mid],
      ['back', geometry.back],
    ];

    for (const [id, coords] of legs) {
      map.addSource(`route-${id}`, { type: 'geojson', data: lineFeature(reduced ? coords : [coords[0]]) });
      map.addLayer({
        id: `route-${id}-glow`, type: 'line', source: `route-${id}`,
        paint: { 'line-color': LEG_COLORS[id], 'line-width': 7, 'line-opacity': 0.16, 'line-blur': 4 },
      });
      map.addLayer({
        id: `route-${id}-line`, type: 'line', source: `route-${id}`,
        paint: {
          'line-color': LEG_COLORS[id], 'line-width': 2.4, 'line-opacity': 0.95,
          ...(id === 'back' ? { 'line-dasharray': [1.6, 1.6] } : {}),
        },
      });
    }

    // Tages-Marker
    const seen = new Set<number>();
    for (const stop of routeData.stops) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `map-marker map-marker--${stop.leg}`;
      el.setAttribute('aria-label', `Tag ${stop.day}: ${stop.name}`);
      const first = !seen.has(stop.day);
      seen.add(stop.day);
      el.innerHTML = first ? `<span class="map-marker__label">${String(stop.day).padStart(2, '0')}</span>` : '';
      el.addEventListener('click', () => {
        renderRoutePanelDay(stop.day);
        document.querySelectorAll('.map-marker.is-active').forEach((m) => m.classList.remove('is-active'));
        el.classList.add('is-active');
      });
      new maplibregl.Marker({ element: el }).setLngLat([stop.lng, stop.lat]).addTo(map);
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14 }).setText(stop.name);
      el.addEventListener('mouseenter', () => popup.setLngLat([stop.lng, stop.lat]).addTo(map));
      el.addEventListener('mouseleave', () => popup.remove());
    }

    // Etappen zeichnen sich nacheinander beim ersten Sichtbarwerden
    if (!reduced) {
      const animate = (sourceId: string, coords: number[][], duration: number, delay: number) => {
        const src = map.getSource(sourceId) as unknown as { setData: (d: unknown) => void };
        const start = performance.now() + delay;
        const tick = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - start) / duration));
          const eased = 1 - Math.pow(1 - t, 2.5);
          const n = Math.max(1, Math.round(coords.length * eased));
          src.setData(lineFeature(coords.slice(0, n)));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      animate('route-out', geometry.out, 1800, 200);
      animate('route-mid', geometry.mid, 1100, 1900);
      animate('route-back', geometry.back, 1600, 2900);
    }
  });

  // Toggle: alle Etappen / einzeln
  const toggleWrap = document.querySelector('[data-render="route-toggle"]')!;
  toggleWrap.innerHTML = `
    <button type="button" data-leg="all" aria-pressed="true">Alles</button>
    <button type="button" data-leg="out" aria-pressed="false">Ans Meer</button>
    <button type="button" data-leg="mid" aria-pressed="false">In den Wein</button>
    <button type="button" data-leg="back" aria-pressed="false">Heim</button>`;
  toggleWrap.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-leg]');
    if (!btn || !map.isStyleLoaded()) return;
    const leg = btn.dataset.leg!;
    toggleWrap.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    for (const id of ['out', 'mid', 'back']) {
      const on = leg === 'all' || leg === id;
      for (const layer of [`route-${id}-line`, `route-${id}-glow`]) {
        map.setLayoutProperty(layer, 'visibility', on ? 'visible' : 'none');
      }
    }
    // Marker: mare gehört zu out, vino zu mid, casa zu back
    const legOfMarker: Record<string, string> = { mare: 'out', vino: 'mid', casa: 'back' };
    document.querySelectorAll<HTMLElement>('.map-marker').forEach((m) => {
      const cls = [...m.classList].find((c) => c.startsWith('map-marker--'))?.slice('map-marker--'.length) ?? '';
      m.style.display = leg === 'all' || legOfMarker[cls] === leg ? '' : 'none';
    });
  });

  renderRoutePanelDefault();
}
