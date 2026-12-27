// Tri sloja poda jedan preko drugog. Brušenje briše stari sloj, lakiranje briše sirovi.
import { napraviPod } from './pod.js';

export class Slojevi {
  constructor(korijen, { w, h, gustina, sirina, sjeme }) {
    Object.assign(this, { korijen, w, h, gustina });
    this.uzorak = napraviPod({ w, h, gustina, sirina, sjeme });
    this.lak = this.#dodaj('lakirano');
    this.sirovo = this.#dodaj('sirovo');
    this.staro = this.#dodaj('staro');
    this.vrati();
  }

  #dodaj(ime) {
    const c = document.createElement('canvas');
    c.width = this.uzorak[ime].width;
    c.height = this.uzorak[ime].height;
    c.className = `sloj sloj--${ime}`;
    c.setAttribute('aria-hidden', 'true');
    this.korijen.append(c);
    return c;
  }

  vrati() {
    for (const [c, ime] of [[this.lak, 'lakirano'], [this.sirovo, 'sirovo'], [this.staro, 'staro']]) {
      const ctx = c.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.drawImage(this.uzorak[ime], 0, 0);
    }
  }

  /** Utisne znak u drvo ispod starog poda, blijedo; vidi se tek kad se pod izbrusi, a lak ga potamni. */
  utisni(crtez, { x, y, velicina, sirinaCrteza }) {
    for (const [ime, boja] of [['sirovo', 'rgb(112 66 28 / 0.34)'], ['lakirano', 'rgb(62 26 6 / 0.46)']]) {
      const ctx = this.uzorak[ime].getContext('2d');
      const k = (velicina / sirinaCrteza) * this.gustina;
      ctx.save();
      ctx.setTransform(k, 0, 0, k, (x - velicina / 2) * this.gustina, (y - velicina / 2) * this.gustina);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = boja;
      ctx.fill(crtez, 'evenodd');
      ctx.restore();
    }
  }

  /** Briše traku od (x0,y0) do (x1,y1) kvadratnim otiskom alata, istim koji igra broji kao urađen. */
  #brisi(c, x0, y0, x1, y1, sirina) {
    const ctx = c.getContext('2d');
    ctx.setTransform(this.gustina, 0, 0, this.gustina, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    const koraka = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6));
    // providniji, malo veći otisak pravi mekšu ivicu
    for (const [providnost, d] of [[0.05, sirina * 1.1], [1, sirina]]) {
      ctx.globalAlpha = providnost;
      for (let i = 1; i <= koraka; i++) {
        const x = x0 + ((x1 - x0) * i) / koraka, y = y0 + ((y1 - y0) * i) / koraka;
        ctx.fillRect(x - d / 2, y - d / 2, d, d);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  brusi(x0, y0, x1, y1, sirina) { this.#brisi(this.staro, x0, y0, x1, y1, sirina); }
  lakiraj(x0, y0, x1, y1, sirina) { this.#brisi(this.sirovo, x0, y0, x1, y1, sirina); }

  /** Otkrije krug u sloju, ali samo unutar okvira [x0, y0, x1, y1]. */
  krug(sloj, x, y, r, [x0, y0, x1, y1]) {
    const ctx = this[sloj].getContext('2d');
    ctx.save();
    ctx.setTransform(this.gustina, 0, 0, this.gustina, 0, 0);
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ocisti(sloj) {
    const ctx = this[sloj].getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this[sloj].width, this[sloj].height);
  }

  /** Šapa u svježem laku: vraća komad sirovog drveta i na njemu ostavlja otisak. */
  sapa(x, y, ugao) {
    const ctx = this.sirovo.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    ctx.scale(this.gustina, this.gustina);
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.clip();
    ctx.scale(1 / this.gustina, 1 / this.gustina);
    ctx.drawImage(this.uzorak.sirovo, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.scale(this.gustina, this.gustina);
    ctx.translate(x, y);
    ctx.rotate(ugao + Math.PI / 2);
    ctx.fillStyle = '#5a3317';
    ctx.beginPath();
    ctx.ellipse(0, 3, 5.4, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [px, py] of [[-6, -3], [-2.2, -6.4], [2.2, -6.4], [6, -3]]) {
      ctx.beginPath();
      ctx.ellipse(px, py, 1.9, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
