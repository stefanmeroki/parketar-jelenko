// Čestice piljevine iza brusilice.
export class Piljevina {
  constructor(najvise = 90) {
    this.lista = [];
    this.najvise = najvise;
  }

  dodaj(x, y, smjer, koliko = 1, boja = '#f0dcb4') {
    for (let i = 0; i < koliko && this.lista.length < this.najvise; i++) {
      this.lista.push({ x: x + (Math.random() - 0.5) * 30, y: y - 3, vx: -smjer * (20 + Math.random() * 90), vy: -30 - Math.random() * 70, r: 1 + Math.random() * 2.6, zivot: 1, boja });
    }
  }

  korak(dt) {
    for (const c of this.lista) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 170 * dt;
      c.vx *= 1 - 1.6 * dt;
      c.zivot -= dt * 1.7;
    }
    this.lista = this.lista.filter((c) => c.zivot > 0);
  }

  crtaj(ctx) {
    for (const c of this.lista) {
      ctx.globalAlpha = Math.min(1, c.zivot * 1.6);
      ctx.fillStyle = c.boja;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
