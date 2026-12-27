// Frottez la lampe : le renard lâche un premier indice, puis la réponse, puis un autre.
import jeu from './donnees-kikoukoi.js?v=346aed42';
import { fr, h, melanger, poser } from './outils.js?v=346aed42';

// ses têtes quand il demande, puis quand il répond
const DEMANDE = ['magie', 'malin', 'langue', 'pensif', 'clin', 'perplexe'];
const REPOND = ['pouce', 'fier', 'rieur', 'attendri', 'victoire', 'emerveille'];

const QUI = { ki: 'Qui suis-je ?', kou: 'Où est-ce ?', koi: 'Que suis-je ?' };

export function monter(scene) {
  const img = scene.querySelector('img');
  const pioche = melanger(jeu.themes.flatMap((t) => t.e));
  let k = -1, cache = false;
  const annonce = h('p', { class: 'vh', 'aria-live': 'polite' });
  const bouton = h('button', { class: 'kh__voeu', type: 'button', onclick: frotter }, 'Frottez la lampe');

  function dire(texte, geste) {
    bouton.classList.add('dit');
    bouton.replaceChildren(fr(texte), h('small', {}, geste));
    annonce.textContent = fr(texte);
  }

  function frotter() {
    if (cache) { dire(`C'était : ${pioche[k].r}.`, 'Un autre ?'); poser(img, REPOND[k % REPOND.length]); }
    else {
      k = (k + 1) % pioche.length;
      dire(`« ${pioche[k].i} » ${QUI[pioche[k].f]}`, 'Voir la réponse');
      poser(img, DEMANDE[k % DEMANDE.length]);
    }
    cache = !cache;
  }

  scene.append(bouton, annonce);
  img.addEventListener('click', frotter);
}
