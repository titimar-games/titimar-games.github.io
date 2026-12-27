// Le pion avance dans le sommaire à mesure qu'on lit.
const som = document.querySelector('.tx__som');
if (som) {
  const pion = som.querySelector('.pion'), liens = [...som.querySelectorAll('a')];
  const titres = liens.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let actuel = -1;
  const suivre = () => {
    const seuil = innerHeight * .3;
    let k = titres.findLastIndex((t) => t.getBoundingClientRect().top <= seuil);
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = titres.length - 1;
    if (k === actuel) return;
    liens[actuel]?.removeAttribute('aria-current');
    actuel = k;
    const a = liens[k];
    if (!a) return;
    a.setAttribute('aria-current', 'true');
    pion.style.translate = `0 ${a.offsetTop + a.offsetHeight / 2 - pion.getBoundingClientRect().height / 2 - 1}px`;
    if (a.offsetTop < som.scrollTop || a.offsetTop + a.offsetHeight > som.scrollTop + som.clientHeight) som.scrollTop = a.offsetTop - som.clientHeight / 2;
  };
  let prevu = false;
  addEventListener('scroll', () => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; suivre(); }); } }, { passive: true });
  addEventListener('resize', suivre);
  suivre();
}
// Sur un téléphone, choisir un titre referme le sommaire.
document.querySelector('.tx__poche')?.addEventListener('click', (e) => { if (e.target.closest('a')) e.currentTarget.open = false; });
