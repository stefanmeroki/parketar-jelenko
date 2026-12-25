// Zvuk mašine se pravi u pregledaču, a mačka je pravi snimak (src/zvukovi).
// Kreće tek kad igrač pokrene igru; izbor uključen/isključen se pamti.
const KLJUC = 'jelenko-igra-zvuk';
const SNIMCI = ['mjau-1.mp3', 'mjau-2.mp3', 'mjau-3.mp3'].map((ime) => new URL(`../../zvukovi/${ime}`, import.meta.url));

export class Zvuk {
  constructor() {
    this.ukljucen = true;
    this.snimci = [];
    this.redni = 0;
    try { this.ukljucen = localStorage.getItem(KLJUC) !== 'ne'; } catch { /* privatni prozor */ }
  }

  /** Poziva se iz klika, jer pregledač samo tada dozvoljava zvuk. */
  pripremi() {
    if (!this.ukljucen) return;
    if (!this.ac) this.#napravi();
    this.ac?.resume();
  }

  prebaci() {
    this.ukljucen = !this.ukljucen;
    try { localStorage.setItem(KLJUC, this.ukljucen ? 'da' : 'ne'); } catch { /* privatni prozor */ }
    if (this.ukljucen) this.pripremi();
    else this.ac?.suspend();
    return this.ukljucen;
  }

  /** Pusti snimak mačke; naizmjenično, da Geri ne mjauče svaki put isto. */
  mjau() {
    if (!this.ukljucen || !this.ac || !this.snimci.length) return;
    this.mjauk?.stop(); // novo mjaukanje prekida prethodno
    const izvor = (this.mjauk = this.ac.createBufferSource()), jacina = this.ac.createGain();
    izvor.buffer = this.snimci[this.redni++ % this.snimci.length];
    izvor.playbackRate.value = 0.97 + Math.random() * 0.06;
    jacina.gain.value = 0.9;
    izvor.connect(jacina).connect(this.ac.destination);
    izvor.start();
  }

  async #ucitajSnimke() {
    const ucitani = await Promise.all(SNIMCI.map(async (adresa) => {
      try {
        const odgovor = await fetch(adresa);
        if (!odgovor.ok) return null;
        const podaci = await odgovor.arrayBuffer();
        return await new Promise((da, ne) => { this.ac.decodeAudioData(podaci, da, ne); });
      } catch { return null; } // bez snimka igra radi dalje, samo bez mjaukanja
    }));
    this.snimci = ucitani.filter(Boolean);
  }

  #napravi() {
    const Kontekst = window.AudioContext || window.webkitAudioContext;
    if (!Kontekst) return;
    const ac = (this.ac = new Kontekst());
    this.motor = ac.createGain();
    this.motor.gain.value = 0;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    this.osc = ac.createOscillator();
    this.osc.type = 'sawtooth';
    this.osc.frequency.value = 74;
    const bafer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const podaci = bafer.getChannelData(0);
    for (let i = 0; i < podaci.length; i++) podaci[i] = (Math.random() * 2 - 1) * 0.5;
    const sum = ac.createBufferSource();
    sum.buffer = bafer;
    sum.loop = true;
    this.osc.connect(filter);
    sum.connect(filter);
    filter.connect(this.motor).connect(ac.destination);
    this.osc.start();
    sum.start();
    this.#ucitajSnimke();
  }

  masina(jacina) {
    if (!this.ukljucen || !this.ac) return;
    this.motor.gain.setTargetAtTime(jacina * 0.09, this.ac.currentTime, 0.08);
    this.osc.frequency.setTargetAtTime(66 + jacina * 26, this.ac.currentTime, 0.1);
  }

  ton(frekvencija, trajanje = 0.12, tip = 'triangle') {
    if (!this.ukljucen || !this.ac) return;
    const o = this.ac.createOscillator(), g = this.ac.createGain(), t = this.ac.currentTime;
    o.type = tip;
    o.frequency.value = frekvencija;
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + trajanje);
    o.connect(g).connect(this.ac.destination);
    o.start(t);
    o.stop(t + trajanje);
  }
}
