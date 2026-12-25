// Upit. Adresa servisa je u src/podaci/sajt.json ("formaEndpoint"). Dok je prazna, ništa se ne šalje.
import { $, $$ } from '../pomocno.js';

const GRESKE = {
  ime: (v) => (v.trim().length < 2 ? 'Upišite ime da znam kome se javljam.' : ''),
  telefon: (v) => (/^\+?[\d\s/().-]+$/.test(v.trim()) && v.replace(/\D/g, '').length >= 8 ? '' : 'Upišite broj telefona, npr. 065 123 456.'),
  email: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Email nije potpun. Ispravite ga ili ostavite prazno.'),
  kvadratura: (v, polje) => (polje.validity.badInput || (v && !(Number(v) > 0 && Number(v) <= 5000)) ? 'Upišite broj kvadrata, npr. 45.' : ''),
};

export function pokreniFormu() {
  const forma = $('.upit');
  const status = $('.upit__status', forma);
  const dugme = $('.upit__posalji', forma);
  const { endpoint, email } = forma.dataset;
  forma.noValidate = true;

  function provjeri(polje) {
    const pravilo = GRESKE[polje.name];
    if (!pravilo) return true;
    const greska = pravilo(polje.value, polje);
    const mjesto = $(`#${polje.id}-greska`, forma);
    mjesto.textContent = greska;
    polje.setAttribute('aria-invalid', String(Boolean(greska)));
    return !greska;
  }

  const polja = $$('input, select, textarea', forma);
  for (const polje of polja) {
    polje.addEventListener('blur', () => { if (polje.value) provjeri(polje); });
    polje.addEventListener('input', () => { if (polje.getAttribute('aria-invalid') === 'true') provjeri(polje); });
  }

  function javi(vrsta, ...sadrzaj) {
    status.className = `upit__status upit__status--${vrsta}`;
    status.replaceChildren(...sadrzaj);
  }

  function mailtoLink(podaci) {
    const tekst = [...podaci].filter(([k, v]) => v && !k.startsWith('_')).map(([k, v]) => `${k}: ${v}`).join('\n');
    const a = document.createElement('a');
    a.href = `mailto:${email}?subject=${encodeURIComponent('Upit za parket')}&body=${encodeURIComponent(tekst)}`;
    a.textContent = 'Pošaljite ga iz svog emaila';
    return a;
  }

  forma.addEventListener('submit', async (e) => {
    e.preventDefault();
    const neispravna = polja.filter((polje) => !provjeri(polje));
    if (neispravna.length) {
      javi('greska', 'Upit nije poslat. Ispravite označena polja.');
      neispravna[0].focus();
      return;
    }
    const podaci = new FormData(forma);
    if (podaci.get('_zamka')) return; // popunio robot
    podaci.delete('_zamka');

    if (!endpoint) {
      javi('proba', 'Probna verzija: forma je ispravno popunjena, ali upit nije poslat. Slanje se uključuje kad se upiše formaEndpoint.');
      return;
    }
    dugme.disabled = true;
    dugme.textContent = 'Šaljem…';
    try {
      const odgovor = await fetch(endpoint, { method: 'POST', body: podaci, headers: { Accept: 'application/json' } });
      if (!odgovor.ok) throw new Error(String(odgovor.status));
      forma.reset();
      javi('uspjeh', 'Upit je poslat. Javiću vam se na broj koji ste ostavili.');
    } catch {
      javi('greska', 'Upit nije poslat, veza sa serverom nije uspjela. ', mailtoLink(podaci), ' ili pozovite.');
    } finally {
      dugme.disabled = false;
      dugme.textContent = 'Pošalji upit';
    }
  });
}
