// Dugmad, tabla sa vremenom i upravljanje za igru "Izbrusi pod".
import { $, petlja, gustinaPlatna } from '../pomocno.js';
import { Igra, VRIJEME } from '../igrica/igra.js';
import { Zvuk } from '../igrica/zvuk.js';

const REKORD = 'jelenko-igra-rekord';
const SMJEROVI = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };

const procitajRekord = () => { try { return Number(localStorage.getItem(REKORD)) || 0; } catch { return 0; } };
const sacuvajRekord = (v) => { try { localStorage.setItem(REKORD, String(v)); } catch { /* privatni prozor */ } };

export function pokreniIgricu() {
  const sekcija = $('.igrica');
  const teren = $('.teren', sekcija);
  const pod = $('.teren__pod', sekcija);
  const poruka = $('.teren__poruka', sekcija);
  const naslov = $('.teren__naslov', sekcija);
  const opis = $('.teren__opis', sekcija);
  const dugme = $('.teren__dugme', sekcija);
  const ponuda = $('.teren__ponuda', sekcija);
  const vrijemeEl = $('[data-vrijeme]', sekcija);
  const procenatEl = $('[data-procenat]', sekcija);
  const mjerac = $('.mjerac', sekcija);
  const etapaEl = $('[data-etapa]', sekcija);
  const rekordEl = $('[data-rekord]', sekcija);
  const zvukDugme = $('.igrica__zvuk', sekcija);
  const prekini = $('.igrica__prekini', sekcija);
  const zvuk = new Zvuk();
  const pritisnute = new Set();
  let igra, oblik;

  const upisiRekord = () => {
    const r = procitajRekord();
    rekordEl.textContent = r ? `${r} s u rezervi` : 'još ga nema';
  };

  const upisiZvuk = () => {
    $('span', zvukDugme).textContent = zvuk.ukljucen ? 'Zvuk uključen' : 'Zvuk isključen';
    zvukDugme.classList.toggle('igrica__zvuk--bez', !zvuk.ukljucen);
  };

  const uToku = () => igra.stanje === 'brusenje' || igra.stanje === 'lakiranje';

  function postavi() {
    const novi = teren.clientWidth < 640 ? 'uspravno' : 'lezece';
    if (novi === oblik) return;
    oblik = novi;
    const [w, h] = oblik === 'uspravno' ? [600, 780] : [1040, 580];
    pod.replaceChildren();
    teren.style.aspectRatio = `${w} / ${h}`;
    igra = new Igra(pod, { w, h, gustina: Math.max(1, gustinaPlatna(1.5) * Math.min(1, teren.clientWidth / w)) });
    povezi();
    upisiTablu();
  }

  function upisiTablu() {
    const p = Math.floor(igra.procenat * 100);
    vrijemeEl.textContent = String(Math.ceil(igra.preostalo));
    procenatEl.textContent = String(p);
    mjerac.style.setProperty('--p', igra.procenat);
    vrijemeEl.parentElement.classList.toggle('tabla__vrijeme--malo', uToku() && igra.preostalo < 11);
  }

  function pokazi({ n, o, d, saPonudom = false }) {
    naslov.textContent = n;
    opis.textContent = o;
    dugme.textContent = d;
    ponuda.hidden = !saPonudom;
    poruka.hidden = false;
    teren.classList.remove('teren--igra');
    prekini.hidden = true;
    pritisnute.clear();
    zvuk.masina(0);
  }

  function igraj() {
    poruka.hidden = true;
    prekini.hidden = false;
    teren.classList.add('teren--igra');
    teren.focus({ preventScroll: true });
    $('.tabla', sekcija).scrollIntoView({ block: 'start', behavior: 'smooth' });
    p.kreni();
  }

  function povezi() {
    igra.addEventListener('etapa', ({ detail }) => {
      const natpisi = { brusenje: 'Brušenje', prelaz: 'Izbrušeno', lakiranje: 'Lakiranje' };
      etapaEl.textContent = natpisi[detail.etapa];
      mjerac.classList.toggle('mjerac--lak', detail.etapa === 'lakiranje');
      if (detail.etapa === 'prelaz') {
        upisiTablu();
        zvuk.masina(0);
        zvuk.ton(520, 0.15); setTimeout(() => zvuk.ton(780, 0.25), 140);
      }
    });
    igra.addEventListener('ekser', () => { zvuk.ton(180, 0.2, 'square'); navigator.vibrate?.(60); });
    igra.addEventListener('kafa', () => zvuk.ton(660, 0.18));
    igra.addEventListener('mackaDolazi', () => zvuk.mjau());
    igra.addEventListener('macka', () => { zvuk.mjau(); navigator.vibrate?.(30); });
    igra.addEventListener('sapa', () => zvuk.ton(300, 0.05));
    igra.addEventListener('kraj', ({ detail }) => {
      upisiTablu();
      if (detail.pobjeda) {
        const s = Math.floor(detail.preostalo);
        const novi = s > procitajRekord();
        if (novi) { sacuvajRekord(s); upisiRekord(); }
        etapaEl.textContent = 'Gotovo';
        [523, 659, 784].forEach((f, i) => setTimeout(() => zvuk.ton(f, 0.25), i * 130));
        pokazi({
          n: s >= 25 ? 'Pod kao ogledalo!' : 'Pod je gotov!',
          o: `Završili ste sa ${s} s u rezervi.${novi ? ' To je novi rekord.' : ''} Pravi pod ipak prepustite meni.`,
          d: 'Igraj ponovo', saPonudom: true,
        });
      } else {
        pokazi({
          n: 'Vrijeme je isteklo',
          o: `${detail.etapa === 'brusenje' ? 'Izbrusili' : 'Lakirali'} ste ${Math.floor(detail.procenat * 100)}% poda. Idite red po red, pokupite kafu i otjerajte Geri čim se pojavi.`,
          d: 'Probaj opet', saPonudom: true,
        });
      }
      dugme.focus({ preventScroll: true });
    });
  }

  dugme.addEventListener('click', () => {
    zvuk.pripremi();
    postavi();
    igra.kreni();
    igraj();
  });

  prekini.addEventListener('click', () => {
    igra.nova();
    igra.crtaj(0);
    etapaEl.textContent = 'Brušenje';
    mjerac.classList.remove('mjerac--lak');
    upisiTablu();
    pokazi({ n: 'Izbrusi pod', o: uputstvo, d: 'Pokreni brusilicu' });
    p.stani();
    dugme.focus({ preventScroll: true });
  });
  const uputstvo = opis.textContent;

  zvukDugme.addEventListener('click', () => {
    zvuk.prebaci();
    upisiZvuk();
  });

  // Prst ili miš: majstor ide ka tački. Kod prsta je tačka malo iznad, da ga ruka ne zakloni.
  const naCilj = (e) => {
    if (!uToku()) return;
    if (e.pointerType !== 'mouse' && !teren.hasPointerCapture(e.pointerId)) return;
    const r = pod.getBoundingClientRect();
    const pomak = e.pointerType === 'touch' ? 46 : 0;
    igra.cilj = { x: ((e.clientX - r.left) / r.width) * igra.w, y: ((e.clientY - pomak - r.top) / r.height) * igra.h };
  };
  teren.addEventListener('pointerdown', (e) => {
    if (!uToku() || e.target.closest('button, a')) return;
    e.preventDefault();
    teren.focus({ preventScroll: true });
    teren.setPointerCapture(e.pointerId);
    naCilj(e);
  });
  teren.addEventListener('pointermove', naCilj);

  const osvjeziTipke = () => {
    igra.tipke = [...pritisnute].reduce((z, k) => ({ x: z.x + SMJEROVI[k][0], y: z.y + SMJEROVI[k][1] }), { x: 0, y: 0 });
  };
  teren.addEventListener('keydown', (e) => {
    if (!uToku()) return;
    if (e.code === 'Escape') { prekini.click(); return; }
    if (!SMJEROVI[e.code]) return;
    e.preventDefault();
    pritisnute.add(e.code);
    osvjeziTipke();
  });
  teren.addEventListener('keyup', (e) => { if (pritisnute.delete(e.code)) osvjeziTipke(); });
  teren.addEventListener('blur', () => { pritisnute.clear(); osvjeziTipke(); });

  const p = petlja(teren, (dt, vrijeme) => {
    igra.korak(dt, vrijeme);
    if (uToku()) {
      upisiTablu();
      zvuk.masina(igra.stanje === 'brusenje' ? (igra.m.radi ? 1 : 0.35) : 0);
    }
  });

  upisiRekord();
  upisiZvuk();
  vrijemeEl.textContent = String(VRIJEME);
  dugme.disabled = true;
  new IntersectionObserver(([e], posmatrac) => {
    if (!e.isIntersecting) return;
    posmatrac.disconnect();
    postavi();
    dugme.disabled = false;
    let tajmer;
    new ResizeObserver(() => {
      clearTimeout(tajmer);
      tajmer = setTimeout(() => { if (igra.stanje === 'mirno') postavi(); }, 200);
    }).observe(teren);
  }, { rootMargin: '900px 0px' }).observe(teren);
}
