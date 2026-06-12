// Einmaliger Build-Time-Fetch der Routengeometrie via OSRM-Demo-Server.
// Ergebnis wird statisch in src/data/geometry.json gespeichert — die Site
// macht zur Laufzeit keine Routing-Requests.
// Aufruf: node scripts/fetch-route.mjs

import { writeFileSync } from 'node:fs';

// Tag 1: Uster → Gotthard → Mailand → Genua → La Spezia → Corniglia
const OUT = [
  [8.7208, 47.3492], // Uster
  [8.5941, 46.6657], // Göschenen (Gotthard-Nordportal)
  [8.6915, 45.0153], // Raum Alessandria/Tortona (A7-Korridor via Mailand)
  [8.9463, 44.4056], // Genua
  [9.8200, 44.1070], // La Spezia (Ausfahrt)
  [9.6582, 44.1184], // Corniglia
];

// Tag 4: Corniglia → Genua → Asti → Alba → La Morra
const MID = [
  [9.6582, 44.1184], // Corniglia
  [9.8200, 44.1070], // La Spezia
  [8.9463, 44.4056], // Genua
  [8.2064, 44.9007], // Asti
  [8.0353, 44.7006], // Alba
  [7.9344, 44.6396], // La Morra
];

// Tag 7: La Morra → Asti → Mailand → Lago Maggiore (Stresa) → Gotthard → Uster
const BACK = [
  [7.9344, 44.6396], // La Morra
  [8.2064, 44.9007], // Asti
  [8.6210, 45.4500], // Raum Novara (Richtung Norden)
  [8.5273, 45.8853], // Stresa, Lago Maggiore
  [8.5941, 46.6657], // Göschenen
  [8.7208, 47.3492], // Uster
];

async function fetchLeg(a, b) {
  const url = `https://router.project-osrm.org/route/v1/driving/${a[0]},${a[1]};${b[0]},${b[1]}?overview=simplified&geometries=geojson`;
  const res = await fetch(url, { headers: { 'User-Agent': 'levante-roadtrip-planner (one-time build fetch)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const json = await res.json();
  if (json.code !== 'Ok' || !json.routes?.[0]) throw new Error(`OSRM: ${json.code} for ${url}`);
  return json.routes[0].geometry.coordinates;
}

async function fetchChain(points, label) {
  const coords = [];
  for (let i = 0; i < points.length - 1; i++) {
    try {
      const leg = await fetchLeg(points[i], points[i + 1]);
      coords.push(...(coords.length ? leg.slice(1) : leg));
      console.log(`${label} ${i + 1}/${points.length - 1}: ${leg.length} pts`);
    } catch (e) {
      // Fallback: gerade Linie zwischen den Punkten, damit die Karte nie leer ist
      console.warn(`${label} ${i + 1}: ${e.message} — fallback auf Direktlinie`);
      coords.push(points[i], points[i + 1]);
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  return coords.map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]);
}

const out = await fetchChain(OUT, 'out');
const mid = await fetchChain(MID, 'mid');
const back = await fetchChain(BACK, 'back');
writeFileSync(
  new URL('../src/data/geometry.json', import.meta.url),
  JSON.stringify({ stand: new Date().toISOString().slice(0, 10), out, mid, back })
);
console.log(`geometry.json geschrieben: out=${out.length}, mid=${mid.length}, back=${back.length} pts`);
