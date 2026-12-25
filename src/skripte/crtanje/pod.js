// Crta parket u ribljoj kosti. Sva stanja poda dijele isti raspored daščica i iste godove,
// pa brisanje jednog sloja otkriva istu daščicu ispod: staru -> izbrušenu -> lakiranu.

/** Slučajni brojevi sa sjemenom (mulberry32), da pod svaki put izgleda isto. */
export function slucajni(sjeme) {
  let a = sjeme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function platno(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

const hsl = (h, s, l, a = 1) => `hsl(${h} ${s}% ${l}% / ${a})`;

// t je ton daščice, 0..1
const STANJA = {
  staro: {
    podloga: '#150c07',
    boja: (t) => hsl(22 + t * 8, 30 + t * 10, 13 + t * 9),
    god: (t) => hsl(20, 40, 7 + t * 4, 0.5),
    fuga: 1.6,
  },
  grubo: {
    podloga: '#6d4c2c',
    boja: (t) => hsl(32 + t * 4, 42 + t * 8, 56 + t * 11),
    god: (t) => hsl(28, 42, 40 + t * 8, 0.42),
    fuga: 1.4,
  },
  sirovo: {
    podloga: '#b28a57',
    boja: (t) => hsl(34 + t * 4, 52 + t * 8, 68 + t * 11),
    god: (t) => hsl(30, 45, 52 + t * 8, 0.38),
    fuga: 0.8,
  },
  lakirano: {
    podloga: '#6b3c14',
    boja: (t) => hsl(27 + t * 6, 62 + t * 8, 42 + t * 14),
    god: (t) => hsl(22, 62, 27 + t * 8, 0.42),
    fuga: 0.8,
  },
};

/** Sve daščice u ribljoj kosti koje pokrivaju w x h, u sistemu zarotiranom za 45 stepeni. */
function* rasporedDascica(w, h, sirina, odnos) {
  const r = Math.hypot(w, h) / 2 + sirina * odnos;
  const n = Math.ceil(r / sirina);
  for (let red = -n; red <= n; red++) {
    const faza = ((red % (2 * odnos)) + 2 * odnos) % (2 * odnos);
    for (let k = -n - 2 * odnos + faza; k <= n; k += 2 * odnos) {
      yield { x: k * sirina, y: red * sirina, vodoravna: true };
      // uspravna daščica koja dodiruje početak vodoravne
      yield { x: (k - 1) * sirina, y: red * sirina, vodoravna: false };
    }
  }
}

function crtajDascicu(ctx, stil, d, s) {
  const { L, W } = d;
  ctx.fillStyle = stil.boja(d.ton);
  ctx.fillRect(stil.fuga / 2, stil.fuga / 2, L - stil.fuga, W - stil.fuga);

  ctx.save();
  ctx.beginPath();
  ctx.rect(1, 1, L - 2, W - 2);
  ctx.clip();
  ctx.strokeStyle = stil.god(d.ton);
  for (const g of d.godovi) {
    ctx.lineWidth = g.debljina;
    ctx.beginPath();
    ctx.moveTo(-2, g.y);
    ctx.bezierCurveTo(L * 0.3, g.y + g.a, L * 0.6, g.y + g.b, L + 2, g.y + g.c);
    ctx.stroke();
  }
  if (d.cvor) {
    ctx.fillStyle = stil.god(d.ton);
    ctx.beginPath();
    ctx.ellipse(d.cvor.x, d.cvor.y, W * 0.13, W * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(d.cvor.x, d.cvor.y, W * 0.24, W * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  if (s !== 'staro') {
    ctx.fillStyle = 'rgb(255 255 255 / 0.13)';
    ctx.fillRect(1, 1, L - 2, 1);
  }
}

function ostariPod(ctx, w, h, sjeme) {
  const r = slucajni(sjeme + 7);
  const povrsina = w * h;
  // utabane, sive zone
  for (let i = 0; i < povrsina / 60000 + 3; i++) {
    const x = r() * w, y = r() * h, R = 60 + r() * 170;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgb(${r() < 0.5 ? '148 128 104' : '8 5 3'} / ${0.1 + r() * 0.12})`);
    g.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  // ogrebotine
  ctx.lineCap = 'round';
  for (let i = 0; i < povrsina / 5200; i++) {
    const x = r() * w, y = r() * h, u = r() * Math.PI, d = 10 + r() * 60;
    ctx.strokeStyle = `rgb(206 178 142 / ${0.05 + r() * 0.13})`;
    ctx.lineWidth = 0.5 + r();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(u) * d * 0.5 + 4, y + Math.sin(u) * d * 0.5, x + Math.cos(u) * d, y + Math.sin(u) * d);
    ctx.stroke();
  }
  // tragovi šolja i saksija
  for (let i = 0; i < povrsina / 190000 + 1; i++) {
    ctx.strokeStyle = `rgb(6 3 1 / ${0.3 + r() * 0.25})`;
    ctx.lineWidth = 2 + r() * 3;
    ctx.beginPath();
    ctx.arc(r() * w, r() * h, 13 + r() * 24, r() * 6, r() * 6 + 4.6);
    ctx.stroke();
  }
}

function tragoviGrubogBrusenja(ctx, w, h, sjeme) {
  const r = slucajni(sjeme + 13);
  for (let i = 0; i < (w * h) / 1500; i++) {
    const x = r() * w, y = r() * h, d = 24 + r() * 70;
    ctx.strokeStyle = r() < 0.6 ? `rgb(90 58 28 / ${0.06 + r() * 0.12})` : `rgb(255 240 214 / ${0.1 + r() * 0.14})`;
    ctx.lineWidth = 0.6 + r() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + d, y + (r() - 0.5) * 6);
    ctx.stroke();
  }
}

function odsjajLaka(ctx, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgb(255 255 255 / 0.5)');
  g.addColorStop(0.35, 'rgb(255 255 255 / 0)');
  g.addColorStop(0.55, 'rgb(255 255 255 / 0.55)');
  g.addColorStop(0.75, 'rgb(255 255 255 / 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  // odsjaj prozora: četiri okna na podu
  ctx.save();
  ctx.translate(w * 0.62, h * 0.2);
  ctx.transform(1, 0, -0.55, 1, 0, 0);
  const ow = Math.min(w, h) * 0.17, oh = ow * 1.5;
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const o = ctx.createLinearGradient(0, j * oh, 0, (j + 1) * oh);
    o.addColorStop(0, `rgb(255 246 226 / ${j ? 0.16 : 0.27})`);
    o.addColorStop(1, `rgb(255 246 226 / ${j ? 0.03 : 0.16})`);
    ctx.fillStyle = o;
    ctx.fillRect(i * (ow + 8), j * (oh + 8), ow, oh);
  }
  ctx.restore();
}

/**
 * @returns {Record<'staro'|'grubo'|'sirovo'|'lakirano', HTMLCanvasElement>} samo tražena stanja
 */
export function napraviPod({ w, h, gustina = 1, sirina = 34, odnos = 5, sjeme = 1977, stanja = ['staro', 'sirovo', 'lakirano'] }) {
  const L = sirina * odnos, W = sirina;
  const slojevi = stanja.map((ime) => {
    const c = platno(w * gustina, h * gustina);
    const ctx = c.getContext('2d');
    ctx.scale(gustina, gustina);
    ctx.fillStyle = STANJA[ime].podloga;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI / 4);
    return { ime, c, ctx };
  });

  const r = slucajni(sjeme);
  const granica = Math.hypot(w, h) / 2 + L;
  for (const p of rasporedDascica(w, h, W, odnos)) {
    const d = {
      L, W,
      ton: r(),
      godovi: Array.from({ length: 5 + Math.floor(r() * 4) }, () => ({ y: r() * W, a: (r() - 0.5) * 9, b: (r() - 0.5) * 9, c: (r() - 0.5) * 6, debljina: 0.5 + r() * 1.1 })),
      cvor: r() < 0.09 ? { x: L * (0.2 + r() * 0.6), y: W * (0.3 + r() * 0.4) } : null,
    };
    if (Math.hypot(p.x, p.y) > granica + L) continue;
    for (const { ime, ctx } of slojevi) {
      ctx.save();
      if (p.vodoravna) {
        ctx.translate(p.x, p.y);
      } else {
        ctx.translate(p.x + W, p.y);
        ctx.rotate(Math.PI / 2);
      }
      crtajDascicu(ctx, STANJA[ime], d, ime);
      ctx.restore();
    }
  }

  const izlaz = {};
  for (const { ime, c, ctx } of slojevi) {
    ctx.restore();
    if (ime === 'staro') ostariPod(ctx, w, h, sjeme);
    if (ime === 'grubo') tragoviGrubogBrusenja(ctx, w, h, sjeme);
    if (ime === 'lakirano') odsjajLaka(ctx, w, h);
    izlaz[ime] = c;
  }
  return izlaz;
}
