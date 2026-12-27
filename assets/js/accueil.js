import { monter as carte } from './carte-kikoukoi.js?v=ffab284c';
import { monter as cap } from './cap-ou-pas-cap.js?v=ffab284c';
import { fr, rejouer } from './outils.js?v=ffab284c';

carte(document.querySelector('[data-demo="kikoukoi"]'));
cap(document.querySelector('[data-demo="capacap"]'));

// ------------------------------------------------------------- l'addition
const MOTS = {
  2: "À deux, 2,50 € chacun : le prix d'un café, sauf que la soirée dure.",
  3: 'À trois, 1,66 € chacun. Il en reste un centime, gardez-le précieusement.',
  4: 'À quatre, 1,25 € chacun. On a vu des baguettes plus chères.',
  5: 'À cinq, un euro chacun. Tout le monde a la pièce, personne ne la trouve.',
  6: 'À six, chacun laisse 0,83 € et personne ne discute le pourboire.',
  7: "À sept, 0,71 € chacun. Le septième a oublié son portefeuille, et ça ne se voit même pas.",
  8: 'À huit, 0,62 € chacun. Le paquet de chips coûte plus cher.',
};
const table = document.querySelector('[data-table]');
const pions = [...table.querySelectorAll('.table6__pion')];
document.querySelector('.combien').addEventListener('change', (e) => {
  const n = Number(e.target.value);
  pions.forEach((p, k) => {
    const a = Math.PI / 2 + (2 * Math.PI * k) / n, assis = k < n, y = 50 + 37 * Math.sin(a);
    p.style.left = `${assis ? 50 + 43 * Math.cos(a) : 50}%`;
    p.style.top = `${assis ? y : 50}%`;
    p.style.zIndex = assis ? Math.round(10 + y) : 0;
    p.classList.toggle('debout', !assis);
  });
  document.querySelector('[data-part]').textContent = `${(4.99 / n).toFixed(2).replace('.', ',')}\u00a0€`;
  document.querySelector('[data-mot]').textContent = fr(MOTS[n]);
});

const un = document.querySelector('.un__tel');
un.addEventListener('click', () => { navigator.vibrate?.(60); rejouer(un, 'sonne'); });
