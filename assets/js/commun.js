// Chaque page le charge. Le site marche sans lui.
document.documentElement.classList.add('js');

// Le bouton « Installer » reste sous le pouce quand aucun autre n'est à l'écran.
const barre = document.querySelector('.barre');
if (barre) {
  const visibles = new Set();
  const veilleur = new IntersectionObserver((entrees) => {
    for (const e of entrees) { if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target); }
    barre.classList.toggle('sortie', !visibles.size && scrollY > 200);
  });
  document.querySelectorAll('.magasins').forEach((m) => veilleur.observe(m));
}

// Une rangée qui défile du doigt doit aussi défiler au clavier.
const rangees = document.querySelectorAll('.gestes, .vitrine__liste');
if (rangees.length) {
  const mesurer = () => rangees.forEach((r) => {
    if (r.scrollWidth > r.clientWidth + 1) r.tabIndex = 0; else r.removeAttribute('tabindex');
  });
  new ResizeObserver(mesurer).observe(document.documentElement);
}
