// La carte à plusieurs : cet écran devient celui de l'arbitre.
import jeu from './donnees-kikoukoi.js?v=215b4d22';
import { duJour, POINTS, QUOI } from './carte-kikoukoi.js?v=215b4d22';
import { calme, confettis, fr, h, points, poser, regarder } from './outils.js?v=215b4d22';

const PAS = 10000;

export function monter(racine) {
  const carte$ = racine.querySelector('[data-plusieurs]');
  const renard = racine.querySelector('.dk__renard'), bulle = racine.querySelector('.dk__bulle');
  const dire = (t) => { bulle.textContent = fr(t); };
  const etiquette = (f) => { const e = racine.querySelector(`[data-seul] .famille[data-f="${f}"]`).cloneNode(true); e.hidden = false; return e; };
  let rang = duJour(), carte, etage, depuis, enPause, image, veille;

  const arreter = () => { cancelAnimationFrame(image); };
  const reveil = async (oui) => {
    try { if (oui) veille = await navigator.wakeLock?.request('screen'); else { await veille?.release(); veille = null; } } catch { /* l'écran s'éteindra, tant pis */ }
  };

  function accueillir() {
    arreter(); racine.dataset.lit = 1;
    dire("Passez l'écran à l'arbitre. Les autres, regardez le plafond."); poser(renard, 'accueil');
    carte$.replaceChildren(
      h('p', { class: 'dt__consigne' }, "Celui qui tient l'écran voit la réponse et ne la montre à personne. Il lit les indices à voix haute : toutes les dix secondes, un nouveau tombe, et la carte vaut moins."),
      h('p', { class: 'dt__consigne' }, 'Quelqu\'un trouve ? Il touche le bouton, et les points sont pour le plus rapide.'),
      h('div', { style: 'margin-top:22px;display:grid' }, h('button', { class: 'kb', type: 'button', onclick: jouer }, "Je suis l'arbitre")),
    );
  }

  let valeur, fil, pause;
  function jouer() {
    rang = (rang + 1) % jeu.cartes.length; carte = jeu.cartes[rang];
    etage = 0; enPause = false; reveil(true);
    racine.style.setProperty('--f', `var(--${carte.f})`);
    valeur = h('span', { class: 'dt__valeur' });
    fil = h('ol', { class: 'fil' }, POINTS.map((p) => h('li', {}, h('b', {}, String(p)), h('p', {}))));
    pause = h('button', { class: 'kb kb--sombre dt__pause', type: 'button', 'aria-label': 'Mettre en pause', onclick: suspendre }, '❚❚');
    const reponse = h('strong', { tabindex: '-1' }, carte.r);
    carte$.replaceChildren(
      h('p', { class: 'dk__tete' }, etiquette(carte.f), ' ', h('span', {}, QUOI[carte.f]), valeur),
      fil,
      h('p', { class: 'dt__secret' }, 'La réponse, pour vos yeux seulement'),
      h('div', { class: 'cartouche cartouche--reponse' }, reponse),
      h('div', { class: 'dt__ligne' }, pause, h('button', { class: 'kb', type: 'button', onclick: () => finir(POINTS[etage]) }, "Quelqu'un a trouvé !")),
      h('button', { class: 'lien dk__langue', type: 'button', style: 'display:block;margin:12px auto 0', onclick: () => finir(0) }, 'Personne ne trouve'),
    );
    dire('Lisez le premier indice, lentement. Et gardez un visage de marbre.'); poser(renard, 'malin');
    montrer(); regarder(fil.firstElementChild);
    depuis = performance.now(); image = requestAnimationFrame(tourner);
  }

  function montrer() {
    racine.dataset.lit = etage + 1;
    valeur.textContent = points(POINTS[etage]);
    [...fil.children].forEach((li, k) => {
      li.className = k < etage ? 'fil__passe' : k === etage ? 'fil__actif fil__court' : 'fil__futur';
      li.lastElementChild.textContent = k <= etage ? carte.i[k] : '';
    });
  }

  function tourner(t) {
    if (enPause) return;
    const avance = (t - depuis) / PAS, li = fil.children[etage];
    if (avance >= 1) {
      if (etage === 4) { li.style.setProperty('--avance', 1); dire("Dernier indice. Laissez-leur une chance, ou pas."); return; }
      etage++; depuis = t; montrer(); navigator.vibrate?.(35);
      if (etage === 2) { dire("Ils chauffent. Ne souriez pas."); poser(renard, 'pensif'); }
      if (etage === 4) { dire("Un point. S'ils ne trouvent pas là…"); poser(renard, 'suppliant'); }
    } else li.style.setProperty('--avance', calme ? Math.floor(avance * 10) / 10 : avance.toFixed(3));
    image = requestAnimationFrame(tourner);
  }

  let reste;
  function suspendre() {
    enPause = !enPause;
    pause.textContent = enPause ? '▶' : '❚❚';
    pause.setAttribute('aria-label', enPause ? 'Reprendre' : 'Mettre en pause');
    if (enPause) { reste = performance.now() - depuis; arreter(); dire("Pause. Profitez-en pour resservir tout le monde."); }
    else { depuis = performance.now() - reste; dire('On reprend.'); image = requestAnimationFrame(tourner); }
  }

  function finir(gain) {
    arreter(); reveil(false);
    dire(gain ? (gain >= 7 ? `${points(gain)} ! Méfiez-vous de cette personne.` : `${points(gain)}. À qui le tour de lire ?`) : 'Personne ? Je me sens presque coupable.');
    poser(renard, gain ? (gain >= 7 ? 'confettis' : 'victoire') : 'bras-croises');
    if (gain) confettis(renard, ['#e9a93c', '#3c9be0', '#2fbf8f', '#a98cff', '#ffd08a']);
    const reponse = h('strong', { tabindex: '-1' }, carte.r);
    carte$.replaceChildren(
      h('p', { class: 'dk__tete' }, etiquette(carte.f), ' ', h('span', {}, QUOI[carte.f])),
      h('div', { class: 'dk__fin' },
        h('div', { class: 'cartouche cartouche--reponse' }, reponse),
        h('p', { class: 'dk__score' }, h('b', {}, points(gain)), h('span', {}, gain ? 'Pour le plus rapide.' : 'Une carte perdue ne rapporte à personne.')),
        h('p', { class: 'dk__savoir' }, h('strong', {}, 'En savoir +'), ' ', carte.s),
        h('button', { class: 'kb', type: 'button', onclick: jouer }, 'Carte suivante, nouvel arbitre')),
    );
    regarder(reponse);
  }

  return { entrer: accueillir, sortir() { arreter(); reveil(false); } };
}
