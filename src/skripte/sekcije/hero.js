// Naslovna: majstor brusi pa lakira pod. Na računaru ide za mišem, inače radi red po red.
import { $, izmedju, petlja, manjePokreta, gustinaPlatna } from '../pomocno.js';
import { Slojevi } from '../crtanje/slojevi.js';
import { crtajMajstora } from '../crtanje/majstor.js';
import { Piljevina } from '../crtanje/piljevina.js';

const REDOVA = 3; // u tri prolaza se vidi cijeli logo
const SIRENJE = 0.75; // traka se širi malo sporije nego što alat ide, pa ostaje iza njega

const PORUKE = ['Dobar dan!', 'Samo da završim ovaj red.', 'Pazite, ekser!', 'Ispod je zdrav hrast.', 'Kafa može, hvala.'];

export function pokreniHero() {
  const hero = $('.hero');
  const pod = $('.hero__pod');
  const tekst = $('.hero__tekst');
  const oblacic = $('.hero__oblacic');
  const logo = $('.podnozje .logo-pun');
  const logoCrtez = logo && new Path2D($('path', logo).getAttribute('d'));
  let s, ctx, glumci, zona, okvir, traka, trag = [], m, sirinaMase, skala, sirinaPoda, visinaPoda;
  const piljevina = new Piljevina();
  let misDo = 0, cilj = null, vrijemeSad = 0, porukaBr = 0, porukaTajmer, maseDo = 0;

  const usko = () => hero.clientWidth < 900;

  function postavi() {
    const w = hero.clientWidth, h = hero.clientHeight;
    sirinaPoda = w; visinaPoda = h;
    const gustina = gustinaPlatna(w > 1500 ? 1 : 1.5);
    pod.replaceChildren();
    skala = w < 760 ? 0.72 : izmedju(w / 1250, 0.95, 1.3);
    sirinaMase = 62 * skala;
    s = new Slojevi(pod, { w, h, gustina, sirina: w < 760 ? 26 : 38, sjeme: 1977 });
    glumci = document.createElement('canvas');
    glumci.className = 'sloj';
    glumci.width = w * gustina;
    glumci.height = h * gustina;
    pod.append(glumci);
    ctx = glumci.getContext('2d');

    const hr = hero.getBoundingClientRect(), t = tekst.getBoundingClientRect();
    zona = usko()
      ? { x0: 30, x1: w - 30, y0: t.bottom - hr.top + 76, y1: h - 34 }
      : { x0: Math.max(t.right - hr.left + 60, w * 0.54), x1: w - 44, y0: 80, y1: h - 44 };
    const rub = sirinaMase / 2;
    okvir = [zona.x0 - rub, zona.y0 - rub, zona.x1 + rub, zona.y1 + rub];
    traka = ((okvir[3] - okvir[1]) / REDOVA / 2) * 1.2;
    if (logoCrtez) {
      s.utisni(logoCrtez, {
        x: (zona.x0 + zona.x1) / 2,
        y: (zona.y0 + zona.y1) / 2,
        velicina: Math.min(zona.x1 - zona.x0, zona.y1 - zona.y0) + sirinaMase * 0.5,
        sirinaCrteza: logo.viewBox.baseVal.width,
      });
    }
    pocetak();
  }

  function pocetak() {
    const putanja = redovi();
    m = { x: putanja[0][0], y: putanja[0][1], smjer: 1, faza: 0, etapa: 'staro', putanja, radi: true };
    trag = [];
    cilj = null;
    s.vrati();
    s.staro.classList.remove('sloj--nestaje', 'sloj--vraca');
  }

  function redovi() {
    const tacke = [];
    for (let i = 0; i < REDOVA; i++) {
      const y = okvir[1] + ((okvir[3] - okvir[1]) * (i + 0.5)) / REDOVA;
      tacke.push(i % 2 ? [zona.x1, y] : [zona.x0, y], i % 2 ? [zona.x0, y] : [zona.x1, y]);
    }
    return tacke;
  }

  function sljedecaEtapa() {
    if (m.etapa === 'staro') {
      m.etapa = 'sirovo';
      m.putanja = redovi().reverse();
    } else if (m.etapa === 'sirovo') {
      m.etapa = 'pauza';
      m.radi = false;
      m.pauzaDo = vrijemeSad + 8;
      maseDo = m.pauzaDo;
      // na telefonu bi oblačić stao preko logoa, dovoljno je što majstor mahne
      if (!usko()) reci('Gotovo. Ne gazite dok se ne osuši!');
    }
  }

  /** Otkriveno drvo se širi iza alata kao talas, pa jedan prolaz pokrije trećinu poda. */
  function rasiri(vrijeme) {
    for (const t of trag) {
      const udio = Math.min(1, (vrijeme - t.od) / t.traje);
      s.krug(t.sloj, t.x, t.y, sirinaMase / 2 + (traka - sirinaMase / 2) * udio, okvir);
      t.gotov = udio === 1;
    }
    trag = trag.filter((t) => !t.gotov);
  }

  function korak(dt, vrijeme) {
    vrijemeSad = vrijeme;
    const vodiMis = cilj && vrijeme < misDo && m.etapa !== 'pauza';
    if (m.etapa === 'pauza') {
      if (vrijeme > m.pauzaDo) {
        s.staro.classList.add('sloj--vraca');
        pocetak();
      }
    } else {
      const meta = vodiMis ? cilj : m.putanja[0];
      const dx = meta[0] - m.x, dy = meta[1] - m.y, d = Math.hypot(dx, dy);
      // hod prati veličinu majstora, a na širem podu je malo brži
      const brzina = (120 * skala + (zona.x1 - zona.x0) * 0.32) * (m.etapa === 'staro' ? 1 : 0.8);
      const put = Math.min(d, (vodiMis ? Math.max(brzina, 380 * skala) : brzina) * dt);
      m.radi = d > 1.5;
      if (m.radi) {
        const nx = m.x + (dx / d) * put, ny = m.y + (dy / d) * put;
        const koraka = Math.ceil(put / 9);
        const traje = (traka - sirinaMase / 2) / (brzina * SIRENJE);
        for (let i = 1; i <= koraka; i++) {
          const udio = i / koraka;
          trag.push({ x: m.x + (nx - m.x) * udio, y: m.y + (ny - m.y) * udio, od: vrijeme, traje, sloj: m.etapa === 'staro' ? 'staro' : 'sirovo' });
        }
        if (Math.abs(dx) > 4) m.smjer = Math.sign(dx);
        m.faza += put / (11 * skala);
        m.x = nx; m.y = ny;
        if (m.etapa === 'staro' && Math.random() < 0.6) piljevina.dodaj(m.x, m.y, m.smjer);
      } else if (!vodiMis) {
        m.putanja.shift();
        if (!m.putanja.length) sljedecaEtapa();
      }
    }
    rasiri(vrijeme);
    // uz ivicu se okrene, da ne izađe iz slike
    const iza = 95 * skala;
    if (m.x < zona.x0 + iza - 30) m.smjer = -1;
    if (m.x > sirinaPoda - iza) m.smjer = 1;
    piljevina.korak(dt);
    crtaj(vrijeme);
  }

  function crtaj(vrijeme) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, glumci.width, glumci.height);
    ctx.scale(glumci.width / sirinaPoda, glumci.height / visinaPoda);
    piljevina.crtaj(ctx);
    crtajMajstora(ctx, { ...m, vrijeme, skala, alat: m.etapa === 'staro' ? 'brusilica' : 'valjak', mase: vrijeme < maseDo });
    if (!oblacic.hidden) {
      const x = izmedju(m.x - m.smjer * 50 * skala, 120, sirinaPoda - 120);
      // na telefonu su iznad prvog reda dugmad za poziv, pa oblačić ide ispod majstora
      const ispod = usko() && m.y < (okvir[1] + okvir[3]) / 2;
      oblacic.classList.toggle('hero__oblacic--ispod', ispod);
      oblacic.style.transform = ispod
        ? `translate(${x}px, ${m.y + 18}px) translate(-50%, 0)`
        : `translate(${x}px, ${m.y - 142 * skala}px) translate(-50%, -100%)`;
    }
  }

  function reci(tekstPoruke) {
    clearTimeout(porukaTajmer);
    oblacic.textContent = tekstPoruke;
    oblacic.hidden = false;
    porukaTajmer = setTimeout(() => { oblacic.hidden = true; }, 2600);
  }

  const tackaIz = (e) => {
    const r = hero.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || manjePokreta.matches) return;
    const [x, y] = tackaIz(e);
    if (x < zona.x0 - 20 || y < zona.y0 - 60) return;
    cilj = [izmedju(x, zona.x0, zona.x1), izmedju(y, zona.y0, zona.y1)];
    misDo = vrijemeSad + 1.8;
  });

  hero.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const [x, y] = tackaIz(e);
    const kod = Math.abs(x - (m.x - m.smjer * 40 * skala)) < 80 * skala && y < m.y + 20 && y > m.y - 140 * skala;
    if (!kod) return;
    maseDo = vrijemeSad + 1.4;
    reci(PORUKE[porukaBr++ % PORUKE.length]);
    if (manjePokreta.matches) crtaj(vrijemeSad);
  });

  postavi();
  const p = petlja(hero, korak, 0.12);

  function mirnaSlika() {
    // bez pokreta: pod je izbrušen, logo se vidi cijeli, a majstor stoji sa strane
    for (const [, y] of m.putanja) {
      for (let x = zona.x0; x < zona.x1 + 9; x += 9) s.krug('staro', Math.min(x, zona.x1), y, traka, okvir);
    }
    [m.x, m.y] = [zona.x0 + 20 * skala, (zona.y0 + zona.y1) / 2];
    m.smjer = -1; m.radi = false;
    crtaj(0);
  }
  const osvjeziPokret = () => {
    if (manjePokreta.matches) { p.stani(); pocetak(); mirnaSlika(); } else { p.kreni(); }
  };
  osvjeziPokret();
  manjePokreta.addEventListener('change', osvjeziPokret);

  // Na telefonu se visina mijenja kad se sakrije adresna traka, pa se gleda samo širina.
  let tajmer;
  new ResizeObserver(() => {
    if (hero.clientWidth === sirinaPoda && Math.abs(hero.clientHeight - visinaPoda) < 90) return;
    clearTimeout(tajmer);
    tajmer = setTimeout(() => { postavi(); osvjeziPokret(); }, 180);
  }).observe(hero);
}
