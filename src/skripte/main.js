import { pokreniNavigaciju } from './sekcije/navigacija.js';
import { pokreniHero } from './sekcije/hero.js';
import { pokreniUsluge } from './sekcije/usluge.js';
import { pokreniPostupak } from './sekcije/postupak.js';
import { pokreniIgricu } from './sekcije/igrica.js';
import { pokreniGaleriju } from './sekcije/galerija.js';
import { pokreniFormu } from './sekcije/forma.js';

// Svaka cjelina radi za sebe: ako jedna pukne, ostale i dalje rade.
for (const pokreni of [pokreniNavigaciju, pokreniFormu, pokreniGaleriju, pokreniUsluge, pokreniPostupak, pokreniIgricu, pokreniHero]) {
  try {
    pokreni();
  } catch (greska) {
    console.error(pokreni.name, greska);
  }
}
