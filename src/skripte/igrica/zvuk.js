// Zvuk mašine i mačke napravljen u pregledaču, bez audio fajlova.
// Kreće tek kad igrač pokrene igru; izbor uključen/isključen se pamti.
const KLJUC = 'jelenko-igra-zvuk';

export class Zvuk {
  constructor() {
    this.ukljucen = true;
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

  /** Mjaukanje: ton se popne pa spusti, a usta se otvore i zatvore (dva filtera kao glas). */
  mjau() {
    if (!this.ukljucen || !this.ac) return;
    const ac = this.ac, t = ac.currentTime + 0.01, traje = 0.62;
    const visina = 0.94 + Math.random() * 0.14;
    const glas = ac.createOscillator();
    glas.type = 'sawtooth';
    glas.frequency.setValueAtTime(520 * visina, t);
    glas.frequency.linearRampToValueAtTime(860 * visina, t + 0.17);
    glas.frequency.exponentialRampToValueAtTime(430 * visina, t + traje);
    const treperi = ac.createOscillator(), dubina = ac.createGain();
    treperi.frequency.value = 13;
    dubina.gain.value = 16;
    treperi.connect(dubina).connect(glas.frequency);
    const izlaz = ac.createGain();
    izlaz.gain.setValueAtTime(0.0001, t);
    izlaz.gain.exponentialRampToValueAtTime(1.1, t + 0.07);
    izlaz.gain.setValueAtTime(1.1, t + 0.26);
    izlaz.gain.exponentialRampToValueAtTime(0.0001, t + traje);
    for (const [od, vrh, doo, jacina, q] of [[620, 1250, 560, 1, 4], [2300, 2700, 1500, 0.55, 7]]) {
      const f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(od, t);
      f.frequency.linearRampToValueAtTime(vrh, t + 0.22);
      f.frequency.linearRampToValueAtTime(doo, t + traje);
      g.gain.value = jacina;
      glas.connect(f).connect(g).connect(izlaz);
    }
    izlaz.connect(ac.destination);
    for (const o of [glas, treperi]) { o.start(t); o.stop(t + traje); }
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
