# Sajt: parketar Jelenko Stevanović, Bijeljina

HTML, CSS i JavaScript bez biblioteka. Potreban je samo Node (18 ili noviji) za sastavljanje.

    npm run dev      # http://localhost:5173, sam se ponovo sastavi na svaku izmjenu
    npm run build    # gotov sajt u dist/, taj folder ide na hosting

## Probna adresa

https://stefanmeroki.github.io/parketar-jelenko/ (GitHub Pages). Svaki push na `main` je sam osvježi.

## Prije prave objave

Sve je u `src/podaci/sajt.json`:

1. `domen`: upisati pravi. Viber i WhatsApp linkovi se prave sami iz `telefonLink`.
2. `formaEndpoint`: adresa servisa koji upit prosljeđuje na email, npr. Formspree (`https://formspree.io/f/...`). Dok je prazno, forma ne šalje ništa i to jasno napiše.
3. Slike radova su sa Facebook stranice. Nova slika ide u `src/slike/galerija/` u dvije veličine, `ime.webp` (1280 px) i `ime-640.webp`, a naslov u `src/podaci/galerija.json`.
4. Provjeriti sa Jelenkom tekstove: `usluge.json`, `pitanja.json`, korake u `sekcije/postupak.html`.
5. `objavljeno`: staviti `true`. Do tada je sajt sakriven od Googlea (`noindex`), a build odbija objavu dok ima probnih podataka.

Poslije objave: otvoriti Google Business Profile za Bijeljinu i u Google Search Console prijaviti `sitemap.xml`.

## Raspored

    build.mjs            sastavlja dist/ (stranica, podaci za Google, sitemap, robots)
    src/podaci/          tekstovi i podaci
    src/sekcije/         HTML, jedan fajl po cjelini
    src/stilovi/         CSS, jedan fajl po cjelini
    src/skripte/crtanje/ parket, majstor i piljevina (canvas)
    src/skripte/igrica/  pravila igre, mačka, zvuk
    src/zvukovi/         mjaukanje, pravi snimci sa Wikimedia Commons (CC0):
                         Maullido de gata hembra joven.ogg, 2015-11-24.νιαούρισμα.Νιάου.noise reduced.flac
    src/skripte/sekcije/ ponašanje svake cjeline
