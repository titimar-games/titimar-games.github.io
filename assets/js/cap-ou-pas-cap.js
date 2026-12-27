// Trois questions de Capacap : on choisit son thème, puis son courage.
import jeu from './donnees-capacap.js?v=ffab284c';
import { confettis, fr, h, juger, melanger, partager, points, poser, regarder, souris } from './outils.js?v=ffab284c';

export const theme = (id) => jeu.themes.find((t) => t.id === id);
const LIBRES = jeu.themes.filter((t) => t.libre).map((t) => t.id);
const ACCUEIL = [
  'Approchez. Je ne mords que le bois. Votre voisin vous annonce deux thèmes : lequel ?',
  'Deux thèmes. Un seul choix. Prenez votre temps, mais pas trop.',
  'Dernière question. Votre voisin vous regarde. Moi aussi.',
];

/** Les titres du jeu, décernés ici sur trois questions seulement. */
function titre(caps, justes, reussis) {
  if (caps === 3 && justes === 3) return ['Le Sniper', 'Trois « cap », trois bonnes réponses. La table demande à voir sous vos manches.', 'pouce-etoile'];
  if (caps === 0) return ['Le Prudent', justes === 3 ? 'Jamais « cap », toujours juste. Vous mettez votre ceinture dans le canapé.' : 'Jamais « cap ». On ne sait jamais, une question pourrait mordre.', 'pense'];
  if (reussis === 3) return ['Le Généraliste', "Trois sur trois, avec juste ce qu'il faut de courage.", 'pouce-etoile'];
  if (caps >= 2) return ['Le Flambeur', 'Vous avez dit « cap » sans trembler. Les réponses, elles, ont tremblé.', justes ? 'pouce' : 'decu'];
  return ['Le Spécialiste', 'De quoi, on cherche encore.', 'pense-bulle'];
}

export function monter(racine) {
  const q = (s) => racine.querySelector(s);
  const castor = q('.dc__castor'), bulle = q('.dc__bulle'), ecran = q('[data-ecran]'), ondes = q('.dc__ondes');
  let vues = new Set(), rang, total, caps, justes, reussis;

  const dire = (t, pose) => { bulle.textContent = fr(t); if (pose) poser(castor, pose); };
  const afficher = (...e) => { ecran.replaceChildren(...e.flat()); };
  const frapper = () => { ondes.classList.remove('frappe'); void ondes.offsetWidth; ondes.classList.add('frappe'); };

  function compte() {
    q('[data-rang]').textContent = `Question ${rang} sur 3`;
    q('[data-total]').textContent = points(total);
  }

  function commencer() {
    rang = 1; total = 0; caps = 0; justes = 0; reussis = 0;
    if (vues.size > jeu.questions.length - 12) vues = new Set();
    choisir();
  }

  function choisir() {
    compte();
    dire(ACCUEIL[rang - 1], rang === 1 ? 'accueil' : 'pense');
    const deux = melanger(LIBRES.filter((id) => jeu.questions.some((x) => x.t === id && !vues.has(x)))).slice(0, 2).map(theme);
    afficher(h('div', { class: 'plaques' }, deux.map((t) => h('button', { class: 'plaque', type: 'button', style: `--t:${t.c}`, onclick: () => decouvrir(t) }, t.nom))));
  }

  function decouvrir(t) {
    const x = melanger(jeu.questions.filter((y) => y.t === t.id && !vues.has(y)))[0];
    vues.add(x);
    dire('Voilà votre sous-thème. Alors, cap ou pas cap ?', 'pense-bulle');
    afficher(
      h('div', { class: 'plaque plaque--fixe', style: `--t:${t.c}`, tabindex: '-1' }, h('small', {}, t.nom), x.s),
      h('div', { class: 'dc__deux' },
        h('button', { class: 'cb', type: 'button', onclick: () => seul(x, t) }, 'Cap !', h('small', {}, '3 points, sans aide')),
        h('button', { class: 'cb cb--clair', type: 'button', onclick: () => propositions(x, t) }, 'Pas cap !', h('small', {}, '1 point, 4 choix'))),
    );
    regarder(ecran);
  }

  const enonce = (x, t) => [h('p', { class: 'dc__sous', style: `--t:${t.c}` }, x.s), h('p', { class: 'dc__question' }, x.q)];

  function seul(x, t) {
    caps++; frapper();
    dire("Cap ! Voilà. J'aime cette table.", 'marteau');
    const champ = h('input', { type: 'text', placeholder: 'Votre réponse', 'aria-label': 'Votre réponse', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done', maxlength: '60' });
    const forme = h('form', { class: 'dc__champ', onsubmit: (e) => {
      e.preventDefault();
      const v = juger(champ.value, [x.r, ...x.a]);
      if (v === 'vide') { dire('Votre voisin attend. Il a tout son temps.'); champ.focus(); return; }
      resoudre(x, v === 'oui', 3, v === 'proche');
    } }, champ, h('button', { class: 'cb', type: 'submit' }, 'Valider'));
    afficher(enonce(x, t), forme, h('button', { class: 'lien', type: 'button', style: 'justify-self:center', onclick: () => resoudre(x, false, 3) }, 'Je sèche'));
    if (souris) champ.focus({ preventScroll: true }); else regarder(ecran);
  }

  function propositions(x, t) {
    dire("Pas cap. C'est prudent. C'est bien, la prudence. C'est long, surtout.", 'livre');
    afficher(enonce(x, t), h('div', { class: 'dc__choix' }, melanger(x.c).map((c) => h('button', { class: 'cb cb--clair', type: 'button', onclick: () => resoudre(x, c === x.r, 1) }, c))));
    regarder(ecran);
  }

  function resoudre(x, juste, enjeu, proche) {
    const gain = juste ? enjeu : 0;
    total += gain; reussis += juste ? 1 : 0; justes += juste && enjeu === 3 ? 1 : 0;
    if (juste) { frapper(); if (enjeu === 3) confettis(castor, ['#9c5a00', '#e9b65b', '#2e9be0', '#34c759', '#e24c5b']); }
    dire(juste ? (enjeu === 3 ? 'Trois points ! La cour est impressionnée.' : 'Un point. Prudent, mais juste.')
      : proche ? 'Oh, pas loin ! À table, votre voisin aurait peut-être été gentil.' : 'Non. Se tromper ne coûte rien, sauf un peu de fierté.', juste ? 'pouce' : 'decu');
    compte();
    const titreReponse = h('p', { class: 'dc__reponse', tabindex: '-1', style: 'outline:none' }, x.r);
    afficher(
      h('p', { class: `dc__gain dc__gain--${juste ? 'oui' : 'non'}` }, juste ? `Bonne réponse, ${points(gain)}` : 'La bonne réponse était'),
      titreReponse, h('p', { class: 'dc__info' }, x.i),
      h('button', { class: 'cb', type: 'button', onclick: () => { if (rang === 3) conclure(); else { rang++; choisir(); regarder(ecran); } } }, rang === 3 ? 'Voir le verdict' : 'Question suivante'),
    );
    regarder(titreReponse);
  }

  function conclure() {
    const [nom, pourquoi, pose] = titre(caps, justes, reussis);
    frapper();
    q('[data-rang]').textContent = 'Le verdict';
    dire(total >= 7 ? 'Très joli. Imaginez avec sept copains qui parient contre vous.' : 'La séance est levée. On rejoue la tête haute.', pose);
    const nomme = h('strong', { class: 'dc__titre', tabindex: '-1', style: 'outline:none' }, nom);
    afficher(
      nomme, h('p', {}, h('strong', {}, `${points(total)} sur 9. `), pourquoi),
      h('p', { class: 'dc__info' }, 'Dans le jeu, la manche ne fait que commencer : il reste les enchères et les paris de toute la table.'),
      h('div', { class: 'dc__deux' },
        h('button', { class: 'cb cb--clair', type: 'button', onclick: (e) => partager(fr(`Capacap m'a rendu son verdict : « ${nom} », ${points(total)} sur 9.\nCap de faire mieux ?`), '#capacap', e.currentTarget) }, h('span', {}, "Défier quelqu'un")),
        h('button', { class: 'cb', type: 'button', onclick: () => { commencer(); regarder(ecran); } }, 'Rejouer')),
    );
    regarder(nomme);
  }

  commencer();
}
