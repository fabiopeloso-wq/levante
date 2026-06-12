// LEVANTE — zentrale Konfiguration.
// Hier anpassen: Startdatum, Auto. Die Akten von Fabio & Carmen leben in
// src/data/noi.json, alles andere in src/data/*.json.

export const TRIP = {
  title: 'LEVANTE',
  subline: 'Uster → Cinque Terre → Langhe · 7 Tage · 2 Herzen · 1 Auto',
  startDate: '2026-07-03', // Abfahrt, Europe/Zurich (Format YYYY-MM-DD)
  startTime: '05:30', // früh los — der Gotthard verzeiht am Freitagmorgen nichts
  days: 7,
  timezone: 'Europe/Zurich',

  car: {
    model: 'Alfa Romeo Stelvio',
    fuel: 'Benzin',
  },

  origin: { name: 'Uster', lat: 47.3492, lng: 8.7208, alt: 463 },
  sea: { name: 'Corniglia, Cinque Terre', lat: 44.1184, lng: 9.6582, alt: 100 },
  wine: { name: 'La Morra, Langhe', lat: 44.6396, lng: 7.9344, alt: 513 },
};
