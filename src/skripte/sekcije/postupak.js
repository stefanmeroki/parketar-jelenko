// "Kako radim": isti komad poda prolazi kroz četiri stanja dok se skroluje kroz korake.
import { $, $$, izmedju, manjePokreta, gustinaPlatna } from '../pomocno.js';
import { napraviPod } from '../crtanje/pod.js';
import { crtajMajstora } from '../crtanje/majstor.js';

const STANJA = ['staro', 'grubo', 'sirovo', 'lakirano'];
const NAZIVI = ['Zatečeno stanje', 'Grubo izbrušeno', 'Fino izbrušeno', 'Lakirano'];

export function pokreniPostupak() {
  const ploca = $('.postupak__ploca');
  const c = $('canvas', ploca);
  const natpis = $('.postupak__stanje');
  const koraci = $$('.korak');
  const ctx = c.getContext('2d');
  let pod, w = 0, h = 0, gustina = 1, zakazano = false, zadnji = -1, spremno = false;

  function postavi() {
    w = ploca.clientWidth; h = ploca.clientHeight;
    if (!w || !h) return;
    gustina = gustinaPlatna();
    c.width = w * gustina; c.height = h * gustina;
    pod = napraviPod({ w, h, gustina, sirina: w < 500 ? 26 : 40, sjeme: 76300, stanja: STANJA });
    spremno = true;
    crtaj();
  }

  /** 0 = prvi korak, 3 = zadnji; između je prelaz. */
  function napredak() {
    const usko = innerWidth < 900;
    const linija = usko ? ploca.getBoundingClientRect().bottom + (innerHeight - ploca.getBoundingClientRect().bottom) * 0.45 : innerHeight * 0.55;
    const sredine = koraci.map((k) => { const r = k.getBoundingClientRect(); return r.top + r.height / 2; });
    if (linija <= sredine[0]) return 0;
    for (let i = 0; i < sredine.length - 1; i++) {
      if (linija < sredine[i + 1]) return i + (linija - sredine[i]) / (sredine[i + 1] - sredine[i]);
    }
    return sredine.length - 1;
  }

  function crtaj() {
    zakazano = false;
    if (!spremno) return;
    let p = napredak();
    if (manjePokreta.matches) p = Math.round(p);
    const i = Math.min(Math.floor(p), STANJA.length - 1);
    // prelaz se dešava u srednjem dijelu, da svako stanje malo postoji samo
    const t = izmedju((p - i - 0.15) / 0.7, 0, 1);
    const rub = 60 + (w + 60) * t - 60;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(pod[STANJA[i]], 0, 0);
    if (t > 0 && i < STANJA.length - 1) {
      const rw = Math.min(c.width, Math.max(1, Math.round(rub * gustina)));
      ctx.drawImage(pod[STANJA[i + 1]], 0, 0, rw, c.height, 0, 0, rw, c.height);
    }
    if (t > 0 && t < 1) {
      ctx.scale(gustina, gustina);
      const skala = izmedju(h / 330, 0.72, 1.35);
      crtajMajstora(ctx, { x: rub, y: h * 0.72, smjer: 1, faza: p * 26, vrijeme: p * 4, alat: i === 2 ? 'valjak' : 'brusilica', skala });
    }
    const najblizi = Math.round(p);
    if (najblizi !== zadnji) {
      zadnji = najblizi;
      natpis.textContent = NAZIVI[najblizi];
      koraci.forEach((k, n) => k.classList.toggle('korak--aktivan', n === najblizi));
    }
  }

  const zakazi = () => {
    if (!zakazano) { zakazano = true; requestAnimationFrame(crtaj); }
  };

  // Teksture se prave tek kad se sekcija približi.
  new IntersectionObserver(([e], posmatrac) => {
    if (!e.isIntersecting) return;
    posmatrac.disconnect();
    postavi();
    addEventListener('scroll', zakazi, { passive: true });
    let tajmer;
    new ResizeObserver(() => {
      if (ploca.clientWidth === w && ploca.clientHeight === h) return;
      clearTimeout(tajmer);
      tajmer = setTimeout(postavi, 150);
    }).observe(ploca);
  }, { rootMargin: '700px 0px' }).observe(ploca);
}
