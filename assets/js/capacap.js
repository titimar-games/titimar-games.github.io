import { monter as tour } from './cap-ou-pas-cap.js?v=8f2e7752';
import { monter as enchere } from './enchere.js?v=8f2e7752';
import { monter as palettes } from './palettes.js?v=8f2e7752';
import { calme } from './outils.js?v=8f2e7752';

tour(document.querySelector('[data-demo="capacap"]'));
enchere(document.querySelector('[data-demo="enchere"]'));
palettes(document.querySelector('[data-palettes]'));

// Sur un téléphone, le rayon s'ouvre sous le mur : on y descend.
document.querySelector('.etal').addEventListener('change', (e) => {
  const rayon = document.querySelector(`.etal .r${e.target.id.slice(1)}`);
  if (rayon.getBoundingClientRect().top > innerHeight - 160) rayon.scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' });
});
