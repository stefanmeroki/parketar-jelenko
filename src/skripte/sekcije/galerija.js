// Uvećan prikaz slika. Bez JavaScripta linkovi i dalje otvaraju slike.
import { $, $$ } from '../pomocno.js';

export function pokreniGaleriju() {
  const prozor = $('.pregled');
  const linkovi = $$('.rad a');
  const slika = $('.pregled__slika', prozor);
  const naslov = $('.pregled__naslov', prozor);
  const broj = $('.pregled__broj', prozor);

  // Čim je naslovna gotova, slike se učitaju unaprijed, da ne kasne kad se do njih dođe.
  const ucitaj = () => $$('.rad img').forEach((img) => { img.loading = 'eager'; });
  if (document.readyState === 'complete') ucitaj();
  else addEventListener('load', ucitaj, { once: true });

  if (!prozor.showModal) return;
  let sad = 0, pocetakX = null;

  function pokazi(i) {
    sad = (i + linkovi.length) % linkovi.length;
    const a = linkovi[sad];
    const mala = $('img', a);
    slika.src = a.href;
    slika.alt = mala.alt;
    slika.width = mala.getAttribute('width');
    slika.height = mala.getAttribute('height');
    naslov.textContent = $('.rad__naslov', a).textContent;
    broj.textContent = `${sad + 1} / ${linkovi.length}`;
  }

  linkovi.forEach((a, i) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    pokazi(i);
    prozor.showModal();
  }));
  $('.pregled__prije', prozor).addEventListener('click', () => pokazi(sad - 1));
  $('.pregled__dalje', prozor).addEventListener('click', () => pokazi(sad + 1));
  $('.pregled__zatvori', prozor).addEventListener('click', () => prozor.close());
  prozor.addEventListener('click', (e) => { if (e.target === prozor) prozor.close(); });
  prozor.addEventListener('close', () => { linkovi[sad].focus(); slika.removeAttribute('src'); });
  document.addEventListener('keydown', (e) => {
    if (!prozor.open) return;
    if (e.key === 'ArrowLeft') pokazi(sad - 1);
    if (e.key === 'ArrowRight') pokazi(sad + 1);
  });
  prozor.addEventListener('pointerdown', (e) => { pocetakX = e.pointerType === 'touch' ? e.clientX : null; });
  prozor.addEventListener('pointerup', (e) => {
    if (pocetakX === null) return;
    const d = e.clientX - pocetakX;
    if (Math.abs(d) > 45) pokazi(sad + (d < 0 ? 1 : -1));
    pocetakX = null;
  });
}
