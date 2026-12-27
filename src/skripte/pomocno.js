export const $ = (upit, korijen = document) => korijen.querySelector(upit);
export const $$ = (upit, korijen = document) => [...korijen.querySelectorAll(upit)];
export const izmedju = (v, min, max) => Math.min(max, Math.max(min, v));

export const manjePokreta = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Petlja animacije koja radi samo dok je element na ekranu i kartica otvorena.
 * @param {Element} element
 * @param {(dt:number, vrijeme:number)=>void} korak
 * @param {number} najduziKadar koliko sekundi najviše prođe u jednom kadru; veće drži tempo na sporom telefonu
 */
export function petlja(element, korak, najduziKadar = 0.05) {
  let id = 0, proslo = 0, vrijeme = 0, vidljivo = false, ukljuceno = false;
  const okvir = (sad) => {
    // prvi kadar može nositi vrijeme starije od početka, pa razlika ne smije ispod nule
    const dt = izmedju((sad - proslo) / 1000, 0, najduziKadar);
    proslo = sad;
    vrijeme += dt;
    korak(dt, vrijeme);
    id = requestAnimationFrame(okvir);
  };
  const osvjezi = () => {
    const treba = ukljuceno && vidljivo && !document.hidden;
    if (treba && !id) {
      proslo = performance.now();
      id = requestAnimationFrame(okvir);
    } else if (!treba && id) {
      cancelAnimationFrame(id);
      id = 0;
    }
  };
  new IntersectionObserver(([e]) => { vidljivo = e.isIntersecting; osvjezi(); }).observe(element);
  document.addEventListener('visibilitychange', osvjezi);
  return {
    kreni() { ukljuceno = true; osvjezi(); },
    stani() { ukljuceno = false; osvjezi(); },
  };
}

/** Gustina piksela za platna: dovoljno oštro, a ne guši telefon. */
export const gustinaPlatna = (najvise = 1.5) => Math.min(window.devicePixelRatio || 1, najvise);
