// Daske se slažu jedna po jedna kad sekcija dođe na ekran.
import { $, manjePokreta } from '../pomocno.js';

export function pokreniUsluge() {
  const lista = $('.daske');
  if (manjePokreta.matches) return;
  lista.classList.add('daske--cekaju');
  new IntersectionObserver(([e], posmatrac) => {
    if (!e.isIntersecting) return;
    posmatrac.disconnect();
    lista.classList.remove('daske--cekaju');
    lista.classList.add('daske--slazu');
  }, { rootMargin: '0px 0px -12% 0px' }).observe(lista);
}
