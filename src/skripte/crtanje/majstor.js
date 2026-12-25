// Majstor sa brusilicom ili valjkom. Tačka (x, y) je sredina alata na podu, ne stopala,
// jer alat ostavlja trag. Okrenut je udesno kad je smjer 1, ulijevo kad je -1.

export const KORAK_IZA = 66; // koliko je majstor iza alata, u jedinicama lika

const B = {
  kombinezon: '#1f4a3c',
  kombinezonTamni: '#163529',
  kosulja: '#e3c083',
  kosuljaTamna: '#c79d58',
  koza: '#e0a877',
  kozaTamna: '#c98d5d',
  kapa: '#8c3f1f',
  kosa: '#8d8377',
  cipela: '#2a1a10',
  masina: '#d99a4e',
  masinaTamna: '#a86a26',
  celik: '#50565a',
  vreca: '#efe2c8',
  vrecaTamna: '#cdb78f',
};

function ud(ctx, boja, debljina, ...tacke) {
  ctx.strokeStyle = boja;
  ctx.lineWidth = debljina;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tacke[0][0], tacke[0][1]);
  for (const [x, y] of tacke.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
}

function noga(ctx, kuk, faza, boja) {
  const zamah = Math.sin(faza) * 15;
  const podigni = Math.max(0, Math.cos(faza)) * 7;
  const stopalo = [kuk[0] + zamah, -5 - podigni];
  const koljeno = [kuk[0] + zamah * 0.5 + 5, (kuk[1] + stopalo[1]) / 2 - podigni * 0.4];
  ud(ctx, boja, 13, kuk, koljeno, stopalo);
  ctx.fillStyle = B.cipela;
  ctx.beginPath();
  ctx.roundRect(stopalo[0] - 7, stopalo[1] - 2, 20, 8, [5, 6, 2, 2]);
  ctx.fill();
}

function brusilica(ctx, vrijeme, radi) {
  const trese = radi ? Math.sin(vrijeme * 70) * 0.7 : 0;
  const disanje = radi ? 1 + Math.sin(vrijeme * 9) * 0.05 : 0.86;
  ctx.save();
  ctx.translate(0, trese);
  // vreća za prašinu
  ctx.fillStyle = B.vrecaTamna;
  ctx.beginPath();
  ctx.ellipse(-12, -52, 12.5 * disanje, 24 * disanje, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = B.vreca;
  ctx.beginPath();
  ctx.ellipse(-14, -54, 10 * disanje, 21 * disanje, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // drška
  ud(ctx, B.celik, 4.5, [-6, -22], [-34, -64], [-42, -65]);
  // kućište
  ctx.fillStyle = B.masinaTamna;
  ctx.beginPath();
  ctx.roundRect(-25, -30, 52, 24, [12, 9, 4, 4]);
  ctx.fill();
  ctx.fillStyle = B.masina;
  ctx.beginPath();
  ctx.roundRect(-23, -31, 48, 18, [11, 8, 2, 2]);
  ctx.fill();
  ctx.fillStyle = B.celik;
  ctx.beginPath();
  ctx.roundRect(-7, -40, 24, 11, 4);
  ctx.fill();
  // valjak i točak
  ctx.fillStyle = B.celik;
  ctx.beginPath();
  ctx.arc(13, -7, 9, 0, Math.PI * 2);
  ctx.arc(-18, -5, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = B.vreca;
  ctx.lineWidth = 2;
  const o = radi ? vrijeme * 30 : 0.6;
  ctx.beginPath();
  ctx.moveTo(13 - Math.cos(o) * 6, -7 - Math.sin(o) * 6);
  ctx.lineTo(13 + Math.cos(o) * 6, -7 + Math.sin(o) * 6);
  ctx.stroke();
  ctx.restore();
}

function valjak(ctx, vrijeme, radi) {
  const p = radi ? Math.sin(vrijeme * 7) * 2 : 0;
  ud(ctx, B.celik, 4, [p, -9], [-12, -26], [-44, -72]);
  ctx.fillStyle = B.vrecaTamna;
  ctx.beginPath();
  ctx.roundRect(-13 + p, -14, 32, 14, 6);
  ctx.fill();
  ctx.fillStyle = B.masina;
  ctx.beginPath();
  ctx.roundRect(-13 + p, -9, 32, 9, 5);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x:number,y:number,smjer:1|-1,faza:number,vrijeme:number,alat:'brusilica'|'valjak',skala?:number,radi?:boolean,mase?:boolean}} m
 */
export function crtajMajstora(ctx, { x, y, smjer, faza, vrijeme, alat, skala = 1, radi = true, mase = false }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(smjer * skala, skala);

  ctx.fillStyle = 'rgb(20 10 4 / 0.28)';
  ctx.beginPath();
  ctx.ellipse(-KORAK_IZA + 4, 1, 27, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 1, 32, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const njih = Math.abs(Math.sin(faza)) * 2.4;
  const sx = -KORAK_IZA;
  const kuk = [sx, -46 - njih];
  const rame = [sx + 11, -86 - njih];
  const drska = alat === 'brusilica' ? [-40, -65] : [-41, -68];

  ud(ctx, B.kosuljaTamna, 9, rame, [sx + 18, -70 - njih], [drska[0] + 1, drska[1]]);
  noga(ctx, [kuk[0] - 2, kuk[1]], faza + Math.PI, B.kombinezonTamni);
  if (alat === 'brusilica') brusilica(ctx, vrijeme, radi);
  else valjak(ctx, vrijeme, radi);
  noga(ctx, [kuk[0] + 2, kuk[1]], faza, B.kombinezon);

  // trup: košulja pa kombinezon
  ctx.save();
  ctx.translate(kuk[0], kuk[1]);
  ctx.rotate(0.2);
  ctx.fillStyle = B.kosulja;
  ctx.beginPath();
  ctx.roundRect(-15, -48, 30, 38, [13, 13, 4, 4]);
  ctx.fill();
  ctx.fillStyle = B.kombinezon;
  ctx.beginPath();
  ctx.roundRect(-15.5, -20, 31, 29, [3, 3, 11, 11]);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-5, -36, 20, 20, 3);
  ctx.fill();
  ud(ctx, B.kombinezon, 4.5, [-10, -18], [-4, -46]);
  ctx.fillStyle = B.kombinezonTamni;
  ctx.fillRect(1, -30, 10, 8);
  ctx.fillStyle = B.masina; // stolarski metar viri iz džepa
  ctx.fillRect(3, -35, 3.4, 7);
  ctx.restore();

  // glava
  ctx.save();
  ctx.translate(sx + 17, -105 - njih);
  ctx.rotate(0.06);
  ctx.fillStyle = B.kozaTamna;
  ctx.fillRect(-7, 8, 10, 10);
  ctx.fillStyle = B.koza;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.ellipse(14.5, 2.5, 4.6, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = B.kosa;
  ctx.beginPath();
  ctx.arc(-3, 1, 12, Math.PI * 0.72, Math.PI * 1.3);
  ctx.lineTo(-6, -3);
  ctx.fill();
  ctx.fillStyle = B.cipela;
  ctx.beginPath();
  ctx.arc(7.5, -1, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = B.cipela;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(7, 4.6, 4.4, 0.35, 1.75);
  ctx.stroke();
  // kapa sa štitnikom
  ctx.fillStyle = B.kapa;
  ctx.beginPath();
  ctx.arc(-0.5, -4, 14.6, Math.PI, 0);
  ctx.roundRect(4, -7, 21, 4.6, [2, 4, 3, 1]);
  ctx.fill();
  // olovka iza uha
  ud(ctx, B.masina, 2.6, [-9, -2], [5, -6]);
  // štitnik za uši
  ctx.fillStyle = B.celik;
  ctx.beginPath();
  ctx.ellipse(-3.5, 2.5, 4.6, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // bliža ruka
  if (mase) {
    const m = Math.sin(vrijeme * 8) * 7;
    ud(ctx, B.kosulja, 10, rame, [sx + 30, -96], [sx + 38 + m, -122]);
    ctx.fillStyle = B.koza;
    ctx.beginPath();
    ctx.arc(sx + 39 + m, -128, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ud(ctx, B.kosulja, 10, [rame[0] - 4, rame[1]], [sx + 8, -66 - njih], [drska[0] - 7, drska[1] + 1]);
    ctx.fillStyle = B.koza;
    ctx.beginPath();
    ctx.arc(drska[0] - 2, drska[1], 5.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
