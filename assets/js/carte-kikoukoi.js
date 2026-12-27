// La carte du jour : la vraie règle, de vraies cartes, un seul joueur.
import jeu from './donnees-kikoukoi.js?v=215b4d22';
import { confettis, fr, hasard, juger, partager, points, poser, regarder, rejouer } from './outils.js?v=215b4d22';

export const POINTS = [10, 7, 4, 2, 1];
export const QUOI = { ki: 'une personne', kou: 'un lieu', koi: 'une chose' };
const RANGS = ['premier', 'deuxième', 'troisième', 'quatrième', 'cinquième'];

const ENTREE = [
  "Dix points si vous trouvez maintenant. Je vous préviens, ça n'arrive presque jamais.",
  "Encore ? J'en ai deux mille comme celle-là.",
  'Celle-ci est facile. Enfin, pour moi.',
  'Prenez votre temps. Les points, eux, ne vous attendront pas.',
];
const INDICES = [null, 'Sept points. Je vous ai vu hésiter.', 'Quatre. On sent que ça vient.', 'Deux points… Là, je fais un effort.', 'Un point. Après ça, je ne peux plus rien pour vous.'];
const POSES = ['malin', 'clin', 'pensif', 'baille', 'suppliant'];
const RATE = ["Non. Mais j'ai adoré votre assurance.", 'Raté. Dites-le plus fort, parfois ça marche.', 'Toujours pas.', "Non plus. L'arbitre reste de marbre."];
const GAGNE = [
  'Dix points ?! Rendez-moi ma lampe.',
  'Sept points. À table, on se tait et on vous regarde.',
  'Quatre points. Propre.',
  "Deux points. C'est toujours ça que les autres n'auront pas.",
  'Un point. On a eu chaud.',
];

/** La carte d'aujourd'hui : la même pour tout le monde, jusqu'à minuit. */
export function duJour() {
  const [a, m, j] = jeu.depuis.split('-').map(Number), d = new Date();
  const jours = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(a, m - 1, j)) / 864e5);
  return ((jours % jeu.cartes.length) + jeu.cartes.length) % jeu.cartes.length;
}

export function monter(racine) {
  const q = (s) => racine.querySelector(s);
  const renard = q('.dk__renard'), bulle = q('.dk__bulle'), fil = [...racine.querySelectorAll('.fil li')];
  const forme = q('[data-jeu]'), champ = forme.reponse, suivant = q('[data-suivant]'), langue = q('[data-langue]');
  const fin = q('[data-fin]'), contester = q('[data-contester]');
  const jour = duJour();
  let rang = 0, carte, etage, essais, gagnes, dernier;

  const dire = (t) => { bulle.textContent = fr(t); };

  function nouvelle(k) {
    carte = jeu.cartes[(jour + k) % jeu.cartes.length];
    etage = 0; essais = 0; dernier = -1; gagnes = null;
    for (const p of racine.querySelectorAll('.famille')) p.hidden = p.dataset.f !== carte.f;
    racine.style.setProperty('--f', `var(--${carte.f})`);
    q('[data-quoi]').textContent = QUOI[carte.f];
    q('[data-jour]').textContent = k ? 'une carte du jeu' : 'la carte du jour';
    champ.value = '';
    forme.hidden = false; fin.hidden = true;
    dire(ENTREE[k % ENTREE.length]); poser(renard, 'malin');
    montrer();
  }

  function montrer() {
    racine.dataset.lit = etage + 1;
    fil.forEach((li, k) => {
      li.className = k < etage ? 'fil__passe' : k === etage ? 'fil__actif' : 'fil__futur';
      const t = k <= etage ? carte.i[k] : '';
      if (li.lastElementChild.textContent !== t) li.lastElementChild.textContent = t;
    });
    const reste = POINTS[etage + 1];
    suivant.firstChild.textContent = reste ? 'Indice suivant ' : 'Voir la réponse ';
    suivant.lastElementChild.textContent = reste ? `il vaudra ${points(reste)}` : "il n'y a plus d'indice".replace("'", '’');
    langue.hidden = !reste;
  }

  function finir(gain) {
    gagnes = gain;
    forme.hidden = true; fin.hidden = false;
    fil[etage].className = 'fil__actif fil__fini';
    q('[data-reponse]').textContent = carte.r;
    q('[data-points]').textContent = points(gain);
    q('[data-verdict]').textContent = fr(gain ? `Trouvé au ${RANGS[POINTS.indexOf(gain)]} indice.` : 'Personne ne marque, on passe à la suivante.');
    q('[data-savoir]').textContent = carte.s;
    contester.hidden = Boolean(gain) || !essais;
    regarder(q('[data-reponse]'));
  }

  function abandonner() {
    poser(renard, essais ? 'bras-croises' : 'rieur');
    dire("C'était ça. Vous l'aviez sur le bout de la langue, bien sûr.");
    finir(0);
  }

  suivant.addEventListener('click', () => {
    if (etage === 4) { abandonner(); return; }
    etage++; montrer(); poser(renard, POSES[etage]); dire(INDICES[etage]);
  });
  langue.addEventListener('click', abandonner);

  forme.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = juger(champ.value, [carte.r, ...carte.a]);
    if (v === 'vide') { dire("Il faut dire quelque chose. C'est le principe."); champ.focus(); return; }
    if (v === 'oui') {
      poser(renard, etage < 2 ? 'confettis' : 'victoire'); dire(GAGNE[etage]);
      confettis(renard, ['#e9a93c', '#3c9be0', '#2fbf8f', '#a98cff', '#ffd08a']);
      finir(POINTS[etage]); return;
    }
    rejouer(racine, 'non');
    if (v === 'proche') { poser(renard, 'emerveille'); dire('Vous brûlez. Je ne dirai rien de plus.'); }
    else { poser(renard, essais % 2 ? 'fourire' : 'langue'); dire(RATE[essais % RATE.length]); }
    essais++; dernier = etage; champ.select();
  });

  contester.addEventListener('click', () => {
    poser(renard, 'pouce'); dire("Bon, d'accord. Même les arbitres se trompent.");
    finir(POINTS[dernier]);
  });

  q('[data-autre]').addEventListener('click', () => { nouvelle(++rang); suivant.focus({ preventScroll: true }); racine.scrollIntoView({ block: 'nearest' }); });

  q('[data-partager]').addEventListener('click', (e) => {
    const k = POINTS.indexOf(gagnes);
    const cases = POINTS.map((_, i) => (k < 0 || i < k ? '🟪' : i === k ? '🟨' : '⬛')).join('');
    const nom = rang ? 'une carte' : 'la carte du jour';
    const texte = k < 0 ? `Kikoukoi, ${nom} m'a résisté. Cinq indices, zéro point.` : `Kikoukoi, ${nom} : trouvée au ${RANGS[k]} indice, ${points(gagnes)}.`;
    partager(fr(`${texte}\n${cases}\nEt vous ?`), '#kikoukoi', e.currentTarget);
  });

  nouvelle(0);
  return { entrer() { nouvelle(rang); } };
}
