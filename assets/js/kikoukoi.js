import { monter as seul } from './carte-kikoukoi.js?v=e5765a05';
import { monter as plusieurs } from './a-plusieurs.js?v=e5765a05';
import { monter as palettes } from './palettes.js?v=e5765a05';
import { monter as lampe } from './lampe.js?v=e5765a05';

const racine = document.querySelector('[data-demo="kikoukoi"]');
const carteSeule = seul(racine), table = plusieurs(racine);
const modes = document.querySelector('[data-modes]');
modes.hidden = false;
modes.addEventListener('change', (e) => {
  const aPlusieurs = e.target.value === 'plusieurs';
  racine.querySelector('[data-seul]').hidden = aPlusieurs;
  racine.querySelector('[data-plusieurs]').hidden = !aPlusieurs;
  if (aPlusieurs) table.entrer(); else { table.sortir(); carteSeule.entrer(); }
});
palettes(document.querySelector('[data-palettes]'));
lampe(document.querySelector('[data-lampe]'));
