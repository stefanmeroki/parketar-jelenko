// Mačka Geri. Dok se brusi, čeka uz zid. Čim počne lakiranje, šeta po svježem laku.
export class Macka {
  constructor(svijet) {
    this.svijet = svijet;
    this.x = svijet.x0 + (svijet.x1 - svijet.x0) * 0.42;
    this.y = svijet.y0 + 16;
    this.smjer = -1;
    this.faza = 0;
    this.ceka = true; // sjedi uz zid prije prve šetnje
    this.aktivna = false;
    this.pauza = 0;
  }

  /** Prva šetnja kreće sa mjesta gdje čeka, svaka sljedeća sa ivice sobe, na visini y. */
  pusti(y) {
    const { x0, x1, y0, y1 } = this.svijet;
    if (!this.ceka) {
      this.smjer = Math.random() < 0.5 ? 1 : -1;
      this.x = this.smjer === 1 ? x0 - 30 : x1 + 30;
      this.y = Math.min(y1 - 14, y ?? y0 + 40 + Math.random() * (y1 - y0 - 80));
    }
    this.ceka = false;
    this.aktivna = true;
    this.bjezi = false;
    this.talas = Math.random() * 6;
    this.odSape = 0;
  }

  trebaDoci(dt) {
    if (this.aktivna) return false;
    this.pauza -= dt;
    return this.pauza <= 0;
  }

  /** @returns {'sapa'|'pobjegla'|null} */
  korak(dt, majstor) {
    if (!this.aktivna) return null;
    const { x0, x1, y0, y1 } = this.svijet;
    let dogadjaj = null;
    if (!this.bjezi && Math.hypot(majstor.x - this.x, majstor.y - this.y) < 105) {
      this.bjezi = true;
      this.smjer = this.x < majstor.x ? -1 : 1;
      dogadjaj = 'pobjegla';
    }
    const put = (this.bjezi ? 460 : 125) * dt;
    this.x += this.smjer * put;
    this.talas += dt * 1.3;
    if (!this.bjezi) {
      this.y = Math.min(y1 - 10, Math.max(y0 + 30, this.y + Math.sin(this.talas) * 46 * dt));
      this.odSape += put;
      if (this.odSape > 30) {
        this.odSape = 0;
        dogadjaj = 'sapa';
      }
    }
    this.faza += put / 9;
    if (this.x < x0 - 50 || this.x > x1 + 50) {
      this.aktivna = false;
      this.pauza = 1.2 + Math.random() * 1.6;
    }
    return dogadjaj;
  }

  crtaj(ctx, vrijeme) {
    if (!this.aktivna && !this.ceka) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.smjer, 1);
    ctx.fillStyle = 'rgb(20 10 4 / 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const tamna = '#2b2725', bijela = '#f3ead9';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    for (const [nx, pomak] of [[-13, 0], [-8, Math.PI], [10, Math.PI], [15, 0]]) {
      const z = Math.sin(this.faza + pomak) * 7;
      ctx.strokeStyle = tamna;
      ctx.beginPath(); ctx.moveTo(nx, -14); ctx.lineTo(nx + z, -3); ctx.stroke();
      ctx.strokeStyle = bijela;
      ctx.beginPath(); ctx.moveTo(nx + z, -3); ctx.lineTo(nx + z + 1.5, -2); ctx.stroke();
    }
    ctx.strokeStyle = tamna;
    ctx.beginPath();
    ctx.moveTo(-19, -20);
    ctx.bezierCurveTo(-32, -22, -30, -42, -38 + Math.sin(vrijeme * 5) * 4, -46);
    ctx.stroke();
    ctx.fillStyle = tamna;
    ctx.beginPath();
    ctx.ellipse(-1, -19, 21, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(22, -29, 10, 0, Math.PI * 2);
    ctx.moveTo(14, -34); ctx.lineTo(15, -46); ctx.lineTo(22, -38);
    ctx.moveTo(23, -38); ctx.lineTo(30, -46); ctx.lineTo(31, -33);
    ctx.fill();
    ctx.fillStyle = bijela;
    ctx.beginPath();
    ctx.ellipse(27, -25, 5, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -15, 5, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8372d';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(12, -25);
    ctx.lineTo(21, -18.5);
    ctx.stroke();
    ctx.fillStyle = '#b9d36b';
    ctx.beginPath();
    ctx.arc(25, -31, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    this.#plocica(ctx);
  }
  /** Ime iznad mačke, a kad bježi "Mjau!". */
  #plocica(ctx) {
    const tekst = this.bjezi ? 'Mjau!' : 'GERI';
    ctx.font = '800 21px Rokkitt, serif';
    ctx.textAlign = 'center';
    const sirina = ctx.measureText(tekst).width + 18;
    const y = this.y - 78;
    ctx.fillStyle = this.bjezi ? '#8c3f1f' : '#1f4a3c';
    ctx.beginPath();
    ctx.roundRect(this.x - sirina / 2, y, sirina, 25, 6);
    ctx.fill();
    ctx.fillStyle = '#f3e4c8';
    ctx.fillText(tekst, this.x, y + 19);
  }
}
