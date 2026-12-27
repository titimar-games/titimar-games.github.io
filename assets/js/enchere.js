// L'enchère de Capacap : la vraie règle, de vraies questions, trois adversaires de papier.
//
// - le premier doit annoncer ; ensuite on monte ou l'on dit « Pas cap ! », définitif ;
// - annoncer cinq adjuge sur-le-champ ;
// - le challenger gagne ou perd son annonce, le dauphin l'inverse de la sienne ;
// - les autres parient : un point de plus, ou de moins ;
// - on s'arrête dès que le résultat est acquis.
import jeu from './donnees-capacap.js?v=215b4d22';
import { calme, confettis, fr, h, hasard, juger, melanger, partager, points, poser, regarder, souris } from './outils.js?v=215b4d22';

const VOUS = { id: 'vous', nom: 'Vous', c: '#e9a93c' };
const TABLE = [
  VOUS,
  { id: 'lea', nom: 'Léa', c: '#34c759', ose: [0, 1, .62, .16, .02, 0], sait: .66 },
  { id: 'karim', nom: 'Karim', c: '#2e9be0', ose: [0, 1, .94, .8, .44, .07], sait: .48 },
  { id: 'zoe', nom: 'Zoé', c: '#ef6a72', ose: [0, 1, .78, .52, .16, 0], sait: .6 },
];
const MOTS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq'];
const CROIT = [0, .95, .85, .6, .34, .16];

const OUVRE = [
  (j, n) => `${j} ouvre à ${n}. ${n === 'un' ? 'On a connu plus téméraire.' : 'Le ton est donné.'}`,
  (j, n) => `${n} pour ${j}, qui ouvre. Qui dit mieux ?`,
];
const MONTE = [
  (j, n) => `${j} dit ${n}. Une fois…`,
  (j, n) => `${n} pour ${j}. Qui dit mieux ?`,
  (j, n) => `${j} monte à ${n}. J'entends des dents grincer. Pas les miennes.`,
];
const PASSE = [
  (j) => `${j} dit pas cap. C'est définitif.`,
  (j) => `${j} se couche. Avec dignité.`,
  (j) => `Pas cap, dit ${j}. C'est noté, et ce sera répété.`,
];

const libres = jeu.themes.filter((t) => t.libre);
const signe = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const delai = (ms) => new Promise((ok) => setTimeout(ok, calme ? ms * .5 : ms));

export function monter(racine) {
  const q = (s) => racine.querySelector(s);
  const castor = q('.dc__castor'), bulle = q('.dc__bulle'), ecran = q('[data-ecran]'), ondes = q('.dc__ondes');
  const echelle = q('.echelle'), barreaux = [...echelle.children];
  let vues = new Set(), manche = 0, total = 0;
  let paquet, annonces, actifs, haut, challenger, dauphin, paris, rang, justes, rates;

  const dire = (t, pose) => { bulle.textContent = fr(t.charAt(0).toUpperCase() + t.slice(1)); if (pose) poser(castor, pose); };
  const afficher = (...e) => ecran.replaceChildren(...e.flat().filter(Boolean));
  const frapper = () => { ondes.classList.remove('frappe'); void ondes.offsetWidth; ondes.classList.add('frappe'); };
  const pastille = (j) => h('span', { class: 'jeton', style: `--j:${j.c}` }, j.nom);
  const annonceDe = (j) => annonces.get(j) ?? 0;

  barreaux.forEach((li, k) => {
    const b = li.lastElementChild;
    b.setAttribute('aria-label', `Annoncer ${MOTS[k + 1]}`);
    b.addEventListener('click', () => { fermer(); annoncer(VOUS, k + 1); });
  });
  const fermer = () => barreaux.forEach((li) => { li.lastElementChild.disabled = true; });

  function dessiner() {
    barreaux.forEach((li, k) => {
      const n = k + 1, qui = challenger ? null : TABLE.find((j) => annonceDe(j) === n);
      li.className = challenger ? (n <= justes ? 'tenu' : n <= haut ? 'promis' : 'hors') : n <= haut ? 'pris' : '';
      li.firstElementChild.replaceChildren(...(qui ? [pastille(qui)] : challenger && n === haut ? [pastille(challenger)] : []));
    });
  }

  function lots() {
    return [
      h('p', { class: 'de__quoi' }, 'Les cinq sous-thèmes, sans propositions'),
      h('ul', { class: 'de__lots' }, paquet.map((x) => h('li', { style: `--t:${jeu.themes.find((t) => t.id === x.t).c}` }, x.s))),
    ];
  }

  /* ------------------------------------------------------- l'enchère -- */
  function ouvrir() {
    if (vues.size > 34) vues = new Set();
    paquet = melanger(libres).map((t) => {
      const reste = melanger(jeu.questions.filter((x) => x.t === t.id && !vues.has(x)));
      return reste.find((x) => x.d < 3 || Math.random() < .3) ?? reste[0];
    });
    paquet.forEach((x) => vues.add(x));
    annonces = new Map(); haut = 0; challenger = dauphin = null; paris = new Map(); rang = 0; justes = 0; rates = 0;
    const premier = manche % TABLE.length;
    actifs = [...TABLE.slice(premier), ...TABLE.slice(0, premier)];
    dessiner(); afficher(lots());
    if (actifs[0] === VOUS) {
      dire(manche ? 'À vous d\'ouvrir. Un chiffre, s\'il vous plaît.' : 'La séance est ouverte. Vous parlez le premier, et le premier ne peut pas se défiler.', 'accueil');
      ouvrirBarreaux();
    } else { dire(`${actifs[0].nom} ouvre l'enchère.`, 'pense'); jouer(actifs[0]); }
  }

  function ouvrirBarreaux() {
    barreaux.forEach((li, k) => { li.lastElementChild.disabled = k + 1 <= haut; });
    const pas = haut > 0 && h('button', { class: 'cb cb--clair', type: 'button', onclick: () => { fermer(); passer(VOUS); } }, 'Pas cap !');
    afficher(lots(), h('p', { class: 'de__consigne' }, haut ? `Montez au-dessus de ${MOTS[haut]}, ou retirez-vous. Passer est définitif.` : 'Touchez un barreau : combien de bonnes réponses, sur cinq ?'), pas);
  }

  async function jouer(j) {
    await delai(manche || annonces.size ? 1150 : 700);
    const n = haut + 1;
    if (haut === 0) { annoncer(j, j.id === 'karim' || Math.random() < .4 ? 2 : 1); return; }
    if (Math.random() < j.ose[n]) annoncer(j, n < 4 && Math.random() < .16 ? n + 1 : n); else passer(j);
  }

  function annoncer(j, n) {
    annonces.set(j, n); haut = n; dessiner();
    if (n === 5) { dire(j === VOUS ? 'Cinq ! Vous. Devant témoins.' : `${j.nom} dit cinq. Quelqu'un l'arrête ? Non, c'est trop tard.`); adjuger(); return; }
    if (j === VOUS) dire(['', 'Un. On va dire que c\'est un échauffement.', 'Deux. Raisonnable.', 'Trois. La table se redresse.', 'Quatre ! Tiens donc.'][n], n > 2 ? 'pouce' : 'pense');
    else dire(hasard(annonces.size > 1 ? MONTE : OUVRE)(j.nom, MOTS[n]), 'pense');
    suivant(j);
  }

  function passer(j) {
    dire(j === VOUS ? 'Pas cap. La sagesse, ou la peur. L\'une porte souvent l\'autre.' : hasard(PASSE)(j.nom), j === VOUS ? 'livre' : 'pense');
    const k = actifs.indexOf(j);
    actifs.splice(k, 1);
    if (actifs.length === 1) { adjuger(); return; }
    parler(actifs[k % actifs.length]);
  }
  const suivant = (j) => parler(actifs[(actifs.indexOf(j) + 1) % actifs.length]);
  async function parler(j) {
    if (j !== VOUS) { afficher(lots(), h('p', { class: 'de__consigne' }, `${j.nom} réfléchit…`)); jouer(j); return; }
    await delai(annonceDe(VOUS) || haut ? 900 : 0);
    ouvrirBarreaux();
  }

  async function adjuger() {
    fermer(); await delai(950);
    challenger = TABLE.find((j) => annonceDe(j) === haut);
    dauphin = TABLE.filter((j) => j !== challenger && annonceDe(j)).sort((a, b) => annonceDe(b) - annonceDe(a))[0] ?? null;
    frapper(); dessiner();
    for (const j of TABLE) if (j !== challenger && j !== dauphin && j !== VOUS) paris.set(j, Math.random() < CROIT[haut]);
    const moi = challenger === VOUS;
    dire(moi ? 'Adjugé ! Et maintenant, les autres parient sur votre dos.' : `Adjugé à ${challenger.nom}. On va bien rire. Ou pas.`, 'marteau');
    const tete = [
      h('p', { class: 'tampon', tabindex: '-1' }, 'Adjugé'),
      h('p', { class: 'de__promesse' }, moi ? `${haut} bonne${haut > 1 ? 's' : ''} réponse${haut > 1 ? 's' : ''} à tenir sur 5. Réussissez, et vous prenez ${points(haut)}. Sinon, vous les perdez.`
        : `${challenger.nom} doit tenir ${haut} bonne${haut > 1 ? 's' : ''} réponse${haut > 1 ? 's' : ''} sur 5.`),
    ];
    if (moi || dauphin === VOUS) {
      afficher(tete,
        dauphin === VOUS && h('p', { class: 'de__promesse' }, `Vous êtes son dauphin, avec ${MOTS[annonceDe(VOUS)]}. ${challenger.nom} tombe : ${points(annonceDe(VOUS))} pour vous. Sinon, vous les perdez.`),
        listeDesParis(),
        h('button', { class: 'cb', type: 'button', onclick: demander }, moi ? 'Je suis prêt' : `Écouter ${challenger.nom}`));
    } else {
      const parier = (oui) => { paris.set(VOUS, oui); dire(oui ? `Vous croyez en ${challenger.nom}. C'est beau.` : `Contre ${challenger.nom}, et à voix haute. Bien.`, 'pouce'); demander(); };
      afficher(tete, h('p', { class: 'de__consigne' }, `Vous ne jouez pas, donc vous pariez. Bien vu, un point. Mal vu, un de moins.`),
        h('div', { class: 'dc__deux' },
          h('button', { class: 'cb cb--oui', type: 'button', onclick: () => parier(true) }, 'Cap !', h('small', {}, `${challenger.nom} va tenir`)),
          h('button', { class: 'cb cb--non', type: 'button', onclick: () => parier(false) }, 'Pas cap !', h('small', {}, `${challenger.nom} va tomber`))));
    }
    regarder(ecran.firstElementChild);
  }

  function listeDesParis() {
    return h('ul', { class: 'de__paris' }, TABLE.filter((j) => j !== challenger && j !== VOUS).map((j) => h('li', {}, pastille(j),
      j === dauphin ? h('span', {}, `dauphin, à ${annonceDe(j)}`) : h('span', { class: paris.get(j) ? 'oui' : 'non' }, paris.get(j) ? 'Cap !' : 'Pas cap !'))));
  }

  /* ----------------------------------------------------- les questions -- */
  function demander() {
    const x = paquet[rang], t = jeu.themes.find((y) => y.id === x.t);
    const tete = [
      h('p', { class: 'de__rang' }, h('span', {}, `Question ${rang + 1} sur 5`), h('span', {}, `${justes} tenue${justes > 1 ? 's' : ''} sur ${haut}`)),
      h('p', { class: 'dc__sous', style: `--t:${t.c}` }, x.s), h('p', { class: 'dc__question', tabindex: '-1' }, x.q),
    ];
    if (challenger === VOUS) {
      if (!rang) dire('Pas de propositions. Juste vous, et votre promesse.', 'livre');
      const champ = h('input', { type: 'text', placeholder: 'Votre réponse', 'aria-label': 'Votre réponse', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done', maxlength: '60' });
      const forme = h('form', { class: 'dc__champ', onsubmit: (e) => {
        e.preventDefault();
        const v = juger(champ.value, [x.r, ...x.a]);
        if (v === 'vide') { dire('Il faut répondre. Vous avez promis.'); champ.focus(); return; }
        resoudre(x, v === 'oui');
      } }, champ, h('button', { class: 'cb', type: 'submit' }, 'Valider'));
      afficher(tete, forme, h('button', { class: 'lien', type: 'button', style: 'justify-self:center', onclick: () => resoudre(x, false) }, 'Je sèche'));
      if (souris) champ.focus({ preventScroll: true }); else regarder(ecran.firstElementChild.nextElementSibling.nextElementSibling);
      return;
    }
    const sait = Math.random() < challenger.sait + (x.d === 1 ? .2 : x.d === 3 ? -.2 : 0);
    const dit = sait ? x.r : hasard(x.c.filter((c) => c !== x.r));
    afficher(tete, h('p', { class: 'de__dit' }, pastille(challenger), h('q', {}, dit)),
      h('button', { class: 'cb', type: 'button', onclick: () => resoudre(x, sait) }, 'Alors ?'));
    dire(hasard([`${challenger.nom} se lance.`, `${challenger.nom} sourit. C'est mauvais signe.`, 'Silence dans la salle.']), 'pense');
    regarder(ecran.children[2]);
  }

  function resoudre(x, juste) {
    if (juste) { justes++; frapper(); } else rates++;
    rang++;
    dessiner();
    const fini = justes === haut || rates > 5 - haut, moi = challenger === VOUS;
    dire(juste ? (justes === haut ? 'Promesse tenue !' : hasard(['Juste. On continue.', 'Exact. Ne vous emballez pas.', 'Oui !'])) : rates > 5 - haut ? 'Et voilà. C\'est tombé.' : hasard([`Non. ${5 - haut - rates ? 'Il reste une marge.' : 'Plus le droit à l\'erreur.'}`]),
      juste ? 'pouce' : 'decu');
    const r = h('p', { class: 'dc__reponse', tabindex: '-1', style: 'outline:none' }, x.r);
    afficher(
      h('p', { class: `dc__gain dc__gain--${juste ? 'oui' : 'non'}` }, juste ? 'Bonne réponse' : 'La bonne réponse était'), r,
      h('p', { class: 'dc__info' }, x.i),
      fini && rang < 5 && h('p', { class: 'dc__info' }, 'Résultat acquis : les questions restantes ne sont pas posées.'),
      h('button', { class: 'cb', type: 'button', onclick: fini ? compter : demander }, fini ? 'Faire les comptes' : moi ? 'Question suivante' : 'La suite'),
    );
    regarder(r);
  }

  /* ------------------------------------------------------- les comptes -- */
  function compter() {
    const tenu = justes === haut, moi = challenger === VOUS;
    const mvt = new Map([[challenger, tenu ? haut : -haut]]);
    if (dauphin) mvt.set(dauphin, tenu ? -annonceDe(dauphin) : annonceDe(dauphin));
    for (const [j, cap] of paris) mvt.set(j, cap === tenu ? 1 : -1);
    const gain = mvt.get(VOUS) ?? 0;
    total = Math.max(0, total + gain);
    if (moi && tenu) { frapper(); confettis(castor, ['#e9a93c', '#ffd08a', '#2e9be0', '#34c759', '#ef6a72']); }
    dire(moi ? (tenu ? (haut >= 4 ? `${MOTS[haut]} promises, ${MOTS[haut]} tenues. Je m'incline.` : 'Promesse tenue. Petite promesse, mais tenue.') : 'La promesse était belle. On ne retiendra que la chute.')
      : gain > 0 ? 'Vous n\'avez rien fait et vous gagnez. C\'est tout l\'esprit du jeu.' : 'Vous n\'avez rien fait et vous perdez. C\'est aussi l\'esprit du jeu.', moi ? (tenu ? 'pouce-etoile' : 'decu') : gain > 0 ? 'pouce' : 'decu');
    const titre = h('p', { class: 'de__verdict', tabindex: '-1' }, tenu ? 'Challenge réussi' : 'Challenge raté');
    const role = (j) => (j === challenger ? `annonce : ${haut}` : j === dauphin ? `dauphin, à ${annonceDe(j)}` : paris.get(j) ? 'pari : cap' : 'pari : pas cap');
    afficher(titre,
      h('ul', { class: 'de__comptes' }, [...mvt].sort((a, b) => b[1] - a[1]).map(([j, n]) => h('li', {}, pastille(j), h('span', {}, role(j)), h('b', { class: n > 0 ? 'oui' : 'non' }, signe(n))))),
      h('p', { class: 'de__total' }, 'Votre score : ', h('strong', {}, points(total))),
      h('div', { class: 'dc__deux' },
        h('button', { class: 'cb cb--clair', type: 'button', onclick: (e) => partager(fr(moi
          ? `À l'enchère de Capacap, j'ai annoncé ${haut} sur 5. ${tenu ? "J'ai tenu parole." : "Je préfère ne pas en parler."}\nCap de faire mieux ?`
          : `Une enchère de Capacap contre Léa, Karim et Zoé : ${points(total)}.\nCap de faire mieux ?`), 'capacap/#encheres', e.currentTarget) }, h('span', {}, "Défier quelqu'un")),
        h('button', { class: 'cb', type: 'button', onclick: () => { manche++; ouvrir(); regarder(echelle); } }, 'Une autre enchère')));
    regarder(titre);
  }

  ouvrir();
}
