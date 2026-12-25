// Meni na telefonu i traka za poziv koja se pojavi kad naslovna ode sa ekrana.
import { $, $$ } from '../pomocno.js';

export function pokreniNavigaciju() {
  const dugme = $('.zaglavlje__meni');
  const meni = $('.meni');
  const postavi = (otvoren) => {
    dugme.setAttribute('aria-expanded', String(otvoren));
    meni.classList.toggle('meni--otvoren', otvoren);
  };
  dugme.addEventListener('click', () => postavi(dugme.getAttribute('aria-expanded') !== 'true'));
  $$('a', meni).forEach((a) => a.addEventListener('click', () => postavi(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dugme.getAttribute('aria-expanded') === 'true') { postavi(false); dugme.focus(); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.zaglavlje')) postavi(false); });

  // Traka se sklanja i dok se igra ili popunjava forma, da ne smeta.
  const traka = $('.traka');
  const naEkranu = new Set();
  const posmatrac = new IntersectionObserver((unosi) => {
    for (const u of unosi) naEkranu[u.isIntersecting ? 'add' : 'delete'](u.target);
    traka.classList.toggle('traka--vidljiva', naEkranu.size === 0);
  }, { rootMargin: '-15% 0px -15% 0px' });
  [$('.hero'), $('.igrica'), $('.kontakt'), $('.podnozje')].forEach((el) => posmatrac.observe(el));

  const linkovi = new Map($$('a[href^="#"]', meni).map((a) => [a.getAttribute('href').slice(1), a]));
  const pratilac = new IntersectionObserver((unosi) => {
    for (const u of unosi) {
      if (!u.isIntersecting) continue;
      linkovi.forEach((a, id) => {
        if (id === u.target.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  linkovi.forEach((_, id) => pratilac.observe(document.getElementById(id)));
}
