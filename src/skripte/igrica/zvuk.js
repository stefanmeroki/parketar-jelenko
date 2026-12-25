// Zvuk mašine napravljen u pregledaču, bez audio fajlova. Isključen dok ga igrač ne uključi.
export class Zvuk {
  constructor() {
    this.ukljucen = false;
  }

  prebaci() {
    this.ukljucen = !this.ukljucen;
    if (this.ukljucen && !this.ac) this.#napravi();
    if (this.ac) this.ac[this.ukljucen ? 'resume' : 'suspend']();
    return this.ukljucen;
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
