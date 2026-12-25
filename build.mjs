// Sastavlja sajt iz src/ u dist/. Bez zavisnosti.
//   npm run build   jednom
//   npm run dev     build + lokalni server + ponovni build na izmjenu
import { readFile, writeFile, readdir, mkdir, rm, cp, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KORIJEN = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(KORIJEN, 'src');
const DIST = path.join(KORIJEN, 'dist');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = async (ime) => JSON.parse(await readFile(path.join(SRC, 'podaci', `${ime}.json`), 'utf8'));

function htmlUsluge(usluge, { telefon, telefonLink }) {
  return usluge.map((u) => `
      <li class="daska daska--${u.drvo}">
        <h3>${esc(u.naziv)}</h3>
        <p>${esc(u.opis)}</p>${u.poziv ? `
        <a class="dugme dugme--med" href="tel:${esc(telefonLink)}">Pozovi ${esc(telefon)}</a>` : ''}
      </li>`).join('');
}

function htmlGalerija(slike) {
  return slike.map((s, i) => `
      <li class="rad rad--${s.oblik}">
        <a href="slike/galerija/${s.slika}.webp" data-indeks="${i}">
          <img src="slike/galerija/${s.slika}-640.webp" srcset="slike/galerija/${s.slika}-640.webp 640w, slike/galerija/${s.slika}.webp 1280w" sizes="${s.oblik === 'stoji' ? '(max-width: 760px) 50vw, 25vw' : '(max-width: 760px) 100vw, 50vw'}" width="${s.w}" height="${s.h}" alt="${esc(s.alt)}" loading="lazy" decoding="async">
          <span class="rad__naslov">${esc(s.naslov)}</span>
        </a>
      </li>`).join('');
}

function htmlPitanja(pitanja) {
  return pitanja.map((x) => `
      <details class="pitanje">
        <summary><h3>${esc(x.p)}</h3></summary>
        <p>${esc(x.o)}</p>
      </details>`).join('');
}

function strukturiraniPodaci(sajt, usluge, pitanja) {
  const mreze = [sajt.facebook, sajt.instagram, sajt.tiktok].filter((u) => new URL(u).pathname.length > 1);
  const graf = [
    {
      '@type': 'HomeAndConstructionBusiness',
      '@id': `${sajt.domen}/#parketar`,
      name: sajt.firma,
      founder: { '@type': 'Person', name: sajt.ime },
      logo: `${sajt.domen}/slike/ikona.svg`,
      description: sajt.opis,
      url: `${sajt.domen}/`,
      image: `${sajt.domen}/slike/og.jpg`,
      telephone: sajt.telefonLink,
      email: sajt.email,
      address: { '@type': 'PostalAddress', addressLocality: sajt.grad, postalCode: sajt.postanskiBroj, addressRegion: 'Republika Srpska', addressCountry: 'BA' },
      areaServed: { '@type': 'City', name: sajt.grad },
      sameAs: mreze,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Parketarski radovi',
        itemListElement: usluge.map((u) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: u.naziv, description: u.opis } })),
      },
    },
    {
      '@type': 'FAQPage',
      '@id': `${sajt.domen}/#pitanja`,
      mainEntity: pitanja.map((x) => ({ '@type': 'Question', name: x.p, acceptedAnswer: { '@type': 'Answer', text: x.o } })),
    },
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graf }).replace(/</g, '\\u003c');
}

/** Šta je još probno. Dok lista nije prazna, sajt ne treba objaviti. */
function probniPodaci(sajt) {
  const lista = [];
  if (/example\.com|github\.io/.test(sajt.domen)) lista.push('domen (privremena adresa)');
  if (/0{6}$/.test(sajt.telefonLink)) lista.push('telefon i telefonLink');
  if (/example\.com$/.test(sajt.email)) lista.push('email');
  if (!sajt.formaEndpoint) lista.push('formaEndpoint (forma ne šalje ništa)');
  for (const mreza of ['instagram', 'tiktok']) {
    if (new URL(sajt[mreza]).pathname.length <= 1) lista.push(mreza);
  }
  return lista;
}

async function sastaviCss() {
  const folder = path.join(SRC, 'stilovi');
  const fajlovi = (await readdir(folder)).filter((f) => f.endsWith('.css')).sort();
  const dijelovi = await Promise.all(fajlovi.map((f) => readFile(path.join(folder, f), 'utf8')));
  return dijelovi.join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n+/g, '\n');
}

export async function build() {
  const [sajt, usluge, galerija, pitanja, css] = await Promise.all([json('sajt'), json('usluge'), json('galerija'), json('pitanja'), sastaviCss()]);
  const probno = probniPodaci(sajt);
  if (sajt.objavljeno && probno.length) {
    throw new Error(`"objavljeno" je true, a ovo je još probno:\n  - ${probno.join('\n  - ')}`);
  }

  const verzija = createHash('sha1').update(css).digest('hex').slice(0, 8);
  const vrijednosti = {
    ...Object.fromEntries(Object.entries(sajt).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, esc(v)])),
    // za Viber i WhatsApp: međunarodni broj bez plusa, npr. 38765...
    telefonCifre: sajt.telefonLink.replace(/\D/g, ''),
    robots: sajt.objavljeno ? 'index, follow, max-image-preview:large' : 'noindex, nofollow',
    godina: String(new Date().getFullYear()),
    verzija,
    usluge: htmlUsluge(usluge, sajt),
    uslugeOpcije: usluge.map((u) => `<option>${esc(u.naziv)}</option>`).join(''),
    galerija: htmlGalerija(galerija),
    pitanja: htmlPitanja(pitanja),
    strukturiraniPodaci: strukturiraniPodaci(sajt, usluge, pitanja),
  };

  const umetni = async (tekst) => {
    // dio može sadržati drugi dio (npr. zaglavlje sadrži logo)
    for (let m; (m = tekst.match(/\{\{>\s*([\w-]+)\s*\}\}/)); ) {
      const dio = await readFile(path.join(SRC, 'sekcije', `${m[1]}.html`), 'utf8');
      tekst = tekst.replace(m[0], () => dio.trimEnd());
    }
    return tekst.replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (!(k in vrijednosti)) throw new Error(`Nepoznata oznaka {{${k}}}`);
      return vrijednosti[k];
    });
  };

  const stranica = await umetni(await readFile(path.join(SRC, 'index.html'), 'utf8'));
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await Promise.all([
    writeFile(path.join(DIST, 'index.html'), stranica),
    writeFile(path.join(DIST, 'stil.css'), css),
    cp(path.join(SRC, 'skripte'), path.join(DIST, 'skripte'), { recursive: true }),
    cp(path.join(SRC, 'slike'), path.join(DIST, 'slike'), { recursive: true }),
    cp(path.join(SRC, 'fontovi'), path.join(DIST, 'fontovi'), { recursive: true }),
    cp(path.join(SRC, 'zvukovi'), path.join(DIST, 'zvukovi'), { recursive: true }),
    writeFile(path.join(DIST, 'robots.txt'), sajt.objavljeno ? `User-agent: *\nAllow: /\n\nSitemap: ${sajt.domen}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n'),
    writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${sajt.domen}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`),
  ]);
  console.log('Sajt je sastavljen u dist/');
  if (probno.length) console.log(`Još probno (src/podaci/):\n  - ${probno.join('\n  - ')}`);
}

const TIPOVI = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

function serviraj(port) {
  createServer(async (req, res) => {
    const putanja = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let fajl = path.normalize(path.join(DIST, putanja));
    if (fajl !== DIST && !fajl.startsWith(DIST + path.sep)) { res.writeHead(403).end(); return; }
    try {
      if ((await stat(fajl)).isDirectory()) fajl = path.join(fajl, 'index.html');
      const sadrzaj = await readFile(fajl);
      res.writeHead(200, { 'Content-Type': TIPOVI[path.extname(fajl)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(sadrzaj);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nema te stranice');
    }
  }).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));

  let tajmer;
  watch(SRC, { recursive: true }, () => {
    clearTimeout(tajmer);
    tajmer = setTimeout(() => build().catch((e) => console.error(e.message)), 120);
  });
}

try {
  await build();
  if (process.argv.includes('--serve')) serviraj(Number(process.env.PORT) || 5173);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
