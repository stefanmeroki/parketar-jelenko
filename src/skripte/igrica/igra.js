// Pravila igre "Izbrusi pod". Ne zna ništa o dugmadima i natpisima, samo javlja događaje.
import { izmedju } from '../pomocno.js';
import { Slojevi } from '../crtanje/slojevi.js';
import { crtajMajstora } from '../crtanje/majstor.js';
import { Piljevina } from '../crtanje/piljevina.js';
import { Macka } from './macka.js';

export const VRIJEME = 70;
const CELIJA = 20;
const SIRINA = { brusilica: 96, valjak: 82 };
const PRELAZ = 0.9; // kratka pauza između brušenja i lakiranja
const BRZINA = 340;
const DOVOLJNO = 0.94; // dio poda koji se na tabli prikazuje kao 100%
const ZID = 74;
const RUB = 14;

export class Igra extends EventTarget {
  constructor(korijen, { w, h, gustina }) {
    super();
    Object.assign(this, { w, h, gustina });
    this.svijet = { x0: RUB, x1: w - RUB, y0: ZID, y1: h - RUB };
    this.slojevi = new Slojevi(korijen, { w, h, gustina, sirina: 30, sjeme: 2024 });
    this.platno = document.createElement('canvas');
    this.platno.className = 'sloj';
    this.platno.width = w * gustina;
    this.platno.height = h * gustina;
    korijen.append(this.platno);
    this.ctx = this.platno.getContext('2d');
    this.kolona = Math.floor((this.svijet.x1 - this.svijet.x0) / CELIJA);
    this.redova = Math.floor((this.svijet.y1 - this.svijet.y0) / CELIJA);
    this.nova();
  }

  #javi(ime, detalji) {
    this.dispatchEvent(new CustomEvent(ime, { detail: detalji }));
  }

  nova() {
    this.slojevi.vrati();
    this.slojevi.staro.classList.remove('sloj--nestaje');
    this.stanje = 'mirno'; // mirno | brusenje | prelaz | lakiranje | kraj
    this.alat = 'brusilica';
    this.preostalo = VRIJEME;
    this.m = { x: this.w * 0.66, y: this.h * 0.45, smjer: -1, faza: 0, radi: false };
    this.cilj = null;
    this.tipke = { x: 0, y: 0 };
    this.turbo = 0;
    this.stoji = 0;
    this.drmanje = 0;
    this.kafa = null;
    this.doKafe = 12;
    this.ekseri = [];
    this.natpisi = [];
    this.piljevina = new Piljevina(110);
    this.macka = new Macka(this.svijet);
    this.#ocistiMrezu();
    this.#vecIzbruseno();
    this.crtaj(0);
  }

  #ocistiMrezu() {
    this.mreza = new Uint8Array(this.kolona * this.redova);
    this.uradjeno = 0;
    this.izuzeto = 0;
  }

  /** Prvi dio je kratak: gornja polovina i desna strana sobe su već izbrušene. */
  #vecIzbruseno() {
    const { x0, x1, y0, y1 } = this.svijet;
    const granicaX = x0 + (x1 - x0) * 0.74, granicaY = y0 + (y1 - y0) * 0.48;
    const s = 60;
    for (let y = y0 + s / 2; y < granicaY; y += s / 2) this.slojevi.brusi(x0, y, x1, y, s);
    for (let x = x1 - s / 2; x > granicaX; x -= s / 2) this.slojevi.brusi(x, y0, x, y1, s);
    for (let i = 0; i < this.mreza.length; i++) {
      const x = x0 + ((i % this.kolona) + 0.5) * CELIJA, y = y0 + (Math.floor(i / this.kolona) + 0.5) * CELIJA;
      if (y < granicaY || x > granicaX) { this.mreza[i] = 2; this.izuzeto++; }
    }
  }

  kreni() {
    this.nova();
    this.stanje = 'brusenje';
    this.#zabijEksere(2);
    this.#javi('etapa', { etapa: 'brusenje' });
  }

  #zabijEksere(koliko) {
    const { x0, x1, y0, y1 } = this.svijet;
    for (let pokusaj = 0; this.ekseri.length < koliko && pokusaj < 400; pokusaj++) {
      const e = { x: x0 + 70 + Math.random() * (x1 - x0) * 0.55, y: y0 + (y1 - y0) * 0.6 + Math.random() * (y1 - y0) * 0.28 };
      const daleko = this.ekseri.every((o) => Math.hypot(o.x - e.x, o.y - e.y) > 165) && Math.hypot(e.x - this.m.x, e.y - this.m.y) > 130;
      if (daleko) this.ekseri.push(e);
    }
    // oko eksera se ne može brusiti, pa se te ćelije ne broje
    for (const e of this.ekseri) this.#zaCelije(e.x, e.y, 27, (i) => { if (!this.mreza[i]) { this.mreza[i] = 2; this.izuzeto++; } });
  }

  #zaCelije(x, y, pola, radi) {
    const { x0, y0 } = this.svijet;
    for (let r = 0; r < this.redova; r++) {
      const cy = y0 + (r + 0.5) * CELIJA;
      if (Math.abs(cy - y) > pola) continue;
      for (let k = 0; k < this.kolona; k++) {
        if (Math.abs(x0 + (k + 0.5) * CELIJA - x) <= pola) radi(r * this.kolona + k);
      }
    }
  }

  get sirina() {
    return SIRINA[this.alat];
  }

  /** 0..1, gdje je 1 završena etapa. */
  get procenat() {
    return izmedju(this.uradjeno / ((this.mreza.length - this.izuzeto) * DOVOLJNO), 0, 1);
  }

  #predji(nx, ny) {
    const { m, slojevi } = this;
    slojevi[this.stanje === 'brusenje' ? 'brusi' : 'lakiraj'](m.x, m.y, nx, ny, this.sirina);
    m.x = nx;
    m.y = ny;
    this.#zaCelije(nx, ny, this.sirina / 2, (i) => {
      if (this.mreza[i] === 0) { this.mreza[i] = 1; this.uradjeno++; }
    });
  }

  korak(dt, vrijeme) {
    this.drmanje = Math.max(0, this.drmanje - dt * 3);
    this.piljevina.korak(dt);
    for (const n of this.natpisi) { n.y -= 34 * dt; n.zivot -= dt; }
    this.natpisi = this.natpisi.filter((n) => n.zivot > 0);

    if (this.stanje === 'brusenje' || this.stanje === 'lakiranje') {
      this.#kretanje(dt);
      this.#kafa(dt);
      if (this.stanje === 'brusenje') this.#provjeriEksere();
      else this.#provjeriMacku(dt);
      this.preostalo -= dt;
      if (this.procenat >= 1) this.#zavrsiEtapu();
      else if (this.preostalo <= 0) this.#izgubi();
    } else {
      this.m.radi = false;
      if (this.stanje === 'prelaz' && (this.doLaka -= dt) <= 0) this.#kreniLakiranje();
    }
    this.crtaj(vrijeme);
  }

  #kretanje(dt) {
    const { m, svijet } = this;
    if (this.stoji > 0) { this.stoji -= dt; m.radi = false; return; }
    this.turbo = Math.max(0, this.turbo - dt);
    const brzina = BRZINA * (this.turbo ? 1.6 : 1) * dt;
    let dx = this.tipke.x, dy = this.tipke.y;
    if (dx || dy) {
      this.cilj = null;
      const d = Math.hypot(dx, dy);
      dx = (dx / d) * brzina; dy = (dy / d) * brzina;
    } else if (this.cilj) {
      dx = this.cilj.x - m.x; dy = this.cilj.y - m.y;
      const d = Math.hypot(dx, dy);
      if (d > brzina) { dx = (dx / d) * brzina; dy = (dy / d) * brzina; }
    }
    const p = this.sirina / 2;
    const nx = izmedju(m.x + dx, svijet.x0 + p, svijet.x1 - p);
    const ny = izmedju(m.y + dy, svijet.y0 + p, svijet.y1 - p);
    const put = Math.hypot(nx - m.x, ny - m.y);
    m.radi = put > 0.4;
    if (!m.radi) return;
    if (Math.abs(nx - m.x) > 0.8) m.smjer = Math.sign(nx - m.x);
    if (nx < 118) m.smjer = -1;
    if (nx > this.w - 118) m.smjer = 1;
    m.faza += put / 9;
    this.#predji(nx, ny);
    if (this.stanje === 'brusenje') this.piljevina.dodaj(m.x, m.y, m.smjer, 1);
  }

  #kafa(dt) {
    if (!this.kafa) {
      this.doKafe -= dt;
      if (this.doKafe <= 0) {
        const { x0, x1, y0, y1 } = this.svijet;
        this.kafa = { x: x0 + 60 + Math.random() * (x1 - x0 - 120), y: y0 + 60 + Math.random() * (y1 - y0 - 100) };
      }
      return;
    }
    if (Math.hypot(this.kafa.x - this.m.x, this.kafa.y - this.m.y) < 52) {
      this.#natpis('Kafa! Brže ide', this.kafa.x, this.kafa.y - 20);
      this.kafa = null;
      this.doKafe = 14;
      this.turbo = 5;
      this.#javi('kafa');
    }
  }

  #provjeriEksere() {
    const p = this.sirina / 2 - 14;
    const udaren = this.ekseri.find((e) => Math.abs(e.x - this.m.x) < p && Math.abs(e.y - this.m.y) < p);
    if (!udaren) return;
    this.ekseri = this.ekseri.filter((e) => e !== udaren);
    this.preostalo = Math.max(0, this.preostalo - 3);
    this.stoji = 0.45;
    this.drmanje = 1;
    this.piljevina.dodaj(udaren.x, udaren.y, 1, 14, '#ffd27a');
    this.piljevina.dodaj(udaren.x, udaren.y, -1, 14, '#ffd27a');
    this.#natpis('Ekser! −3 s', udaren.x, udaren.y - 26);
    this.#javi('ekser');
  }

  /** Visina na kojoj ima svježeg laka, da mačka ne prođe uzalud. */
  #svjezLak() {
    const lakirane = [];
    this.mreza.forEach((v, i) => { if (v === 1) lakirane.push(i); });
    if (!lakirane.length) return undefined;
    const i = lakirane[Math.floor(Math.random() * lakirane.length)];
    return this.svijet.y0 + (Math.floor(i / this.kolona) + 0.5) * CELIJA;
  }

  #pustiMacku(y) {
    this.macka.pusti(y);
    this.#javi('mackaDolazi');
  }

  #provjeriMacku(dt) {
    if (this.macka.trebaDoci(dt)) this.#pustiMacku(this.#svjezLak());
    const dogadjaj = this.macka.korak(dt, this.m);
    if (dogadjaj === 'pobjegla') this.#javi('macka');
    if (dogadjaj !== 'sapa') return;
    const { x, y, smjer } = this.macka;
    const { x0, y0 } = this.svijet;
    const i = Math.floor((y - y0) / CELIJA) * this.kolona + Math.floor((x - x0) / CELIJA);
    if (x < x0 || x > this.svijet.x1 || this.mreza[i] !== 1) return;
    this.#zaCelije(x, y, 14, (j) => { if (this.mreza[j] === 1) { this.mreza[j] = 0; this.uradjeno--; } });
    this.slojevi.sapa(x, y, smjer === 1 ? 0 : Math.PI);
    this.#javi('sapa');
  }

  #zavrsiEtapu() {
    const etapa = this.stanje;
    this.cilj = null;
    this.kafa = null;
    this.m.radi = false;
    if (etapa === 'brusenje') {
      this.stanje = 'prelaz';
      this.doLaka = PRELAZ;
      this.ekseri = [];
      this.slojevi.staro.classList.add('sloj--nestaje');
      this.#javi('etapa', { etapa: 'prelaz' });
      return;
    }
    this.stanje = 'kraj';
    this.macka.aktivna = false;
    this.slojevi.ocisti('sirovo');
    this.#javi('kraj', { pobjeda: true, preostalo: this.preostalo });
  }

  #kreniLakiranje() {
    this.slojevi.ocisti('staro');
    this.slojevi.staro.classList.remove('sloj--nestaje');
    this.#ocistiMrezu();
    this.#pustiMacku();
    this.doKafe = 6;
    this.#natpis('Lakiraj! Čuvaj pod od Geri', this.w / 2, this.h * 0.45, 2.4);
    this.stanje = 'lakiranje';
    this.alat = 'valjak';
    this.#javi('etapa', { etapa: 'lakiranje' });
  }

  #izgubi() {
    const etapa = this.stanje, procenat = this.procenat;
    this.preostalo = 0;
    this.stanje = 'kraj';
    this.#javi('kraj', { pobjeda: false, etapa, procenat });
  }

  #natpis(tekst, x, y, zivot = 1.3) {
    this.natpisi.push({ tekst, x: izmedju(x, 90, this.w - 90), y, zivot });
  }

  crtaj(vrijeme) {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.platno.width, this.platno.height);
    ctx.scale(this.gustina, this.gustina);
    if (this.drmanje) ctx.translate(Math.sin(vrijeme * 90) * 5 * this.drmanje, Math.cos(vrijeme * 80) * 3 * this.drmanje);
    this.#crtajZid();
    for (const e of this.ekseri) this.#crtajEkser(e, vrijeme);
    if (this.kafa) this.#crtajKafu(this.kafa, vrijeme);
    this.piljevina.crtaj(ctx);

    const likovi = [
      { y: this.m.y, crtaj: () => crtajMajstora(ctx, { ...this.m, vrijeme, alat: this.alat, skala: 0.98 }) },
      { y: this.macka.y ?? 0, crtaj: () => this.macka.crtaj(ctx, vrijeme) },
    ];
    likovi.sort((a, b) => a.y - b.y).forEach((l) => l.crtaj());

    ctx.textAlign = 'center';
    ctx.font = '800 25px Rokkitt, serif';
    ctx.lineJoin = 'round';
    for (const n of this.natpisi) {
      ctx.globalAlpha = Math.min(1, n.zivot * 2);
      ctx.strokeStyle = '#f3e6cc';
      ctx.lineWidth = 6;
      ctx.strokeText(n.tekst, n.x, n.y);
      ctx.fillStyle = '#2a1a10';
      ctx.fillText(n.tekst, n.x, n.y);
    }
    ctx.globalAlpha = 1;
  }

  #crtajZid() {
    const { ctx, w, h } = this;
    ctx.fillStyle = '#cfd6c0';
    ctx.fillRect(-10, -10, w + 20, ZID - 4);
    ctx.fillStyle = '#c3cbb2';
    for (let x = 10; x < w; x += 44) ctx.fillRect(x, -10, 18, ZID - 4);
    // vrata
    const vx = w * 0.12;
    ctx.fillStyle = '#f3e6cc';
    ctx.fillRect(vx - 7, -10, 104, ZID + 2);
    ctx.fillStyle = '#d9b98a';
    ctx.fillRect(vx, -10, 90, ZID + 2);
    ctx.fillStyle = '#c9a572';
    ctx.fillRect(vx + 12, -10, 66, 50);
    ctx.fillStyle = '#50565a';
    ctx.beginPath();
    ctx.arc(vx + 80, 48, 4, 0, Math.PI * 2);
    ctx.fill();
    // prozor
    const px = w * 0.62;
    ctx.fillStyle = '#f3e6cc';
    ctx.fillRect(px, -10, 170, 50);
    ctx.fillStyle = '#a9cbd0';
    ctx.fillRect(px + 8, -10, 73, 42);
    ctx.fillRect(px + 89, -10, 73, 42);
    // lajsne
    ctx.fillStyle = '#f3e6cc';
    ctx.fillRect(-10, ZID - 14, vx + 3, 14);
    ctx.fillRect(vx + 97, ZID - 14, w, 14);
    ctx.fillStyle = 'rgb(20 10 4 / 0.3)';
    ctx.fillRect(-10, ZID, w + 20, 4);
    ctx.fillStyle = '#efe0c2';
    ctx.fillRect(-10, ZID - 14, RUB + 10, h);
    ctx.fillRect(w - RUB, ZID - 14, RUB + 10, h);
    ctx.fillRect(-10, h - RUB, w + 20, RUB + 10);
  }

  #crtajEkser(e, vrijeme) {
    const { ctx } = this;
    ctx.strokeStyle = `rgb(255 226 170 / ${0.45 + Math.sin(vrijeme * 4 + e.x) * 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#d5dade';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + 5);
    ctx.lineTo(e.x + 3, e.y - 9);
    ctx.stroke();
    ctx.fillStyle = '#f2f4f5';
    ctx.beginPath();
    ctx.ellipse(e.x + 3, e.y - 10, 7, 3.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  #crtajKafu({ x, y }, vrijeme) {
    const { ctx } = this;
    const skok = Math.sin(vrijeme * 4) * 3;
    ctx.fillStyle = 'rgb(20 10 4 / 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y + skok - 6);
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath();
    ctx.ellipse(0, 10, 21, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff8ea';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(14, -2, 6, -1.4, 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-13, -12, 26, 21, [3, 3, 10, 10]);
    ctx.fill();
    ctx.fillStyle = '#3d2717';
    ctx.beginPath();
    ctx.ellipse(0, -11, 11, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgb(255 248 234 / 0.8)';
    ctx.lineWidth = 2.4;
    for (const p of [-5, 4]) {
      ctx.beginPath();
      ctx.moveTo(p, -18);
      ctx.quadraticCurveTo(p + 5 * Math.sin(vrijeme * 3 + p), -25, p, -32);
      ctx.stroke();
    }
    ctx.restore();
  }
}
