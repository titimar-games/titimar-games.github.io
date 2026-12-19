/* Capacap — une enchère jouable, avec les règles du jeu :
   on monte au-dessus de l'enchère courante ou l'on passe, et passer est
   définitif ; le dernier en lice relève le défi ; le second est le plus haut
   enchérisseur parmi ceux qui ont passé, et il ne joue que sa propre mise.
   Les questions sont celles de l'essai gratuit. */
(() => {
  'use strict';

  const racine = document.querySelector('[data-demo-capacap]');
  if (!racine) return;

  const QUESTIONS = [
    { theme: 'Géographie', sous: 'Les montagnes', q: 'Quel est le plus haut sommet du monde ?', a: "L'Everest" },
    {
      theme: 'Musique',
      sous: 'Les instruments de musique',
      q: 'Quel instrument à cordes se cale sous le menton et se joue avec un archet ?',
      a: 'Le violon',
    },
    { theme: 'Sport', sous: 'Le rugby', q: 'Dans quel sens le ballon doit-il obligatoirement être passé ?', a: "Vers l'arrière" },
    {
      theme: 'Insolite & Culture G',
      sous: 'Les records du monde',
      q: 'Dans quel but le livre Guinness des records a-t-il été créé ?',
      a: 'Régler les paris de bistrot',
    },
    {
      theme: 'Cinéma & Séries',
      sous: 'Studio Ghibli',
      q: "Quelle fillette se retrouve prisonnière d'un monde de dieux et d'esprits ?",
      a: 'Chihiro',
    },
  ];

  const $ = (sel) => racine.querySelector(sel);
  const listeJoueurs = $('[data-joueurs]');
  const journal = $('[data-journal]');
  const offres = $('[data-offres]');
  const panneau = $('[data-defi]');
  const castor = $('[data-castor]');
  const bulle = $('[data-bulle]');
  const dossier = castor.getAttribute('src').replace(/castor-[a-z]+\.webp$/, '');

  const signe = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

  function el(tag, attrs, ...enfants) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') n.className = v;
      else if (k === 'texte') n.textContent = v;
      else if (k.startsWith('data-')) n.setAttribute(k, v);
      else n[k] = v;
    });
    enfants.flat().forEach((e) => e != null && n.append(e));
    return n;
  }

  let joueurs;
  let etape;
  let challenger;
  let second;
  let defi;

  function dire(lignes, pose, texte) {
    journal.replaceChildren(
      ...lignes.map((l) => {
        const p = el('p');
        if (typeof l === 'string') p.textContent = l;
        else p.append(l.avant || '', el('strong', { texte: l.fort }));
        return p;
      }),
    );
    castor.src = `${dossier}castor-${pose}.webp`;
    bulle.textContent = texte;
  }

  function dessinerJoueurs(scores) {
    listeJoueurs.replaceChildren(
      ...joueurs.map((j) => {
        let statut;
        if (scores) statut = `${signe(scores[j.nom] || 0)} point${Math.abs(scores[j.nom] || 0) > 1 ? 's' : ''}`;
        else if (challenger && j.nom === challenger.nom) statut = `défi à ${challenger.mise}`;
        else if (second && j.nom === second.nom) statut = `second, sur ${second.mise}`;
        else if (j.sorti) statut = 'a passé';
        else if (j.nom === 'Vous' && !challenger) statut = j.mise ? `mise ${j.mise} · à vous` : 'à vous';
        else statut = `mise ${j.mise}`;
        const actif = challenger ? j.nom === challenger.nom : j.nom === 'Vous';
        const classes = ['joueur'];
        if (actif) classes.push('est-actif');
        if (!challenger && j.sorti) classes.push('est-sorti');
        return el('li', { class: classes.join(' ') }, el('b', { texte: j.nom }), el('span', { texte: statut }));
      }),
    );
  }

  function proposer(minimum) {
    offres.hidden = false;
    offres.querySelectorAll('[data-mise]').forEach((b) => {
      const m = Number(b.dataset.mise);
      b.disabled = m !== 0 && m < minimum;
    });
  }

  function joueur(nom) {
    return joueurs.find((j) => j.nom === nom);
  }

  function commencer() {
    joueurs = [
      { nom: 'Léa', mise: 1, sorti: false },
      { nom: 'Max', mise: 2, sorti: false },
      { nom: 'Inès', mise: 0, sorti: true },
      { nom: 'Vous', mise: 0, sorti: false },
    ];
    etape = 0;
    challenger = null;
    second = null;
    defi = null;
    panneau.hidden = true;
    panneau.replaceChildren();
    dessinerJoueurs();
    proposer(3);
    dire(
      [{ avant: 'Léa ouvre à 1, Max monte à 2, Inès passe. ', fort: 'À vous : plus de 2, ou passer.' }],
      'pense',
      'Combien en êtes-vous capable ?',
    );
  }

  function annoncer(mise) {
    const vous = joueur('Vous');
    const lea = joueur('Léa');
    const max = joueur('Max');
    if (etape === 0) {
      if (mise === 3) {
        vous.mise = 3;
        lea.sorti = true;
        max.mise = 4;
        etape = 1;
        dessinerJoueurs();
        proposer(5);
        dire(
          [{ avant: 'Vous annoncez 3. Léa passe, Max monte à 4. ', fort: 'À vous : 5, ou passer.' }],
          'pense',
          'Max ne lâche rien !',
        );
        return;
      }
      if (mise === 4 || mise === 5) {
        vous.mise = mise;
        lea.sorti = true;
        max.sorti = true;
        adjuger(
          vous,
          max,
          mise === 5
            ? 'Vous annoncez 5 : personne ne peut monter plus haut. Léa et Max passent.'
            : 'Vous annoncez 4. Léa passe, Max passe.',
        );
        return;
      }
      vous.sorti = true;
      lea.mise = 3;
      max.sorti = true;
      adjuger(lea, max, 'Vous passez. La main revient à Léa, qui monte à 3. Max passe.');
      return;
    }
    if (mise === 5) {
      vous.mise = 5;
      max.sorti = true;
      adjuger(vous, max, 'Vous montez à 5. Max passe.');
      return;
    }
    vous.sorti = true;
    adjuger(max, vous, 'Vous passez : Max garde la main, à 4.');
  }

  function adjuger(ch, se, recit) {
    challenger = { nom: ch.nom, mise: ch.mise };
    second = { nom: se.nom, mise: se.mise };
    offres.hidden = true;
    dessinerJoueurs();

    const vousDefiez = ch.nom === 'Vous';
    const vousSecond = se.nom === 'Vous';
    dire(
      [recit, { fort: `Adjugé : ${vousDefiez ? 'vous' : ch.nom}, à ${ch.mise}.` }],
      vousDefiez ? 'livre' : 'pense',
      vousDefiez ? 'Adjugé ! À vous de prouver.' : 'Adjugé ! Vous regardez, cette fois.',
    );

    const autres = joueurs.filter((j) => j.nom !== ch.nom && j.nom !== se.nom).map((j) => j.nom);
    const ligne = (nom, reussi, rate) =>
      el('tr', null, el('th', { scope: 'row', texte: nom }), el('td', { texte: reussi }), el('td', { texte: rate }));
    const enjeu = el(
      'table',
      { class: 'enjeu' },
      el('caption', { texte: `L'enjeu : ${ch.nom === 'Vous' ? 'vous devez' : `${ch.nom} doit`} réussir au moins ${ch.mise} questions sur 5.` }),
      el('thead', null, el('tr', null, el('th', { scope: 'col', texte: 'Joueur' }), el('th', { scope: 'col', texte: 'Défi tenu' }), el('th', { scope: 'col', texte: 'Défi raté' }))),
      el(
        'tbody',
        null,
        ligne(ch.nom, signe(ch.mise), signe(-ch.mise)),
        ligne(`${se.nom} (second)`, signe(-se.mise), signe(se.mise)),
        ligne(autres.join(', '), '0', '0'),
      ),
    );

    const actions = el('div', { class: 'demo-c__actions' });
    let note;
    if (vousDefiez) {
      note = el('p', { class: 'demo-c__note', texte: 'Cinq questions, sans propositions. À la table, un autre joueur juge vos réponses ; ici, soyez honnête.' });
      actions.append(
        el('button', { type: 'button', class: 'demo-c__action demo-c__action--plein', texte: 'Relever le défi', onclick: lancerDefi }),
        el('button', { type: 'button', class: 'demo-c__action', texte: 'Recommencer', onclick: recommencer }),
      );
    } else {
      note = el('p', {
        class: 'demo-c__note',
        texte: vousSecond
          ? `Vous êtes le second : si ${ch.nom} échoue, vous gagnez ${se.mise} points ; s'il réussit, vous les perdez.`
          : `Vous avez passé à temps : quoi qu'il arrive à ${ch.nom}, vous ne risquez rien.`,
      });
      actions.append(el('button', { type: 'button', class: 'demo-c__action demo-c__action--plein', texte: 'Recommencer l\u2019enchère', onclick: recommencer }));
    }
    panneau.replaceChildren(el('h3', { class: 'demo-c__sous-titre', tabIndex: -1, texte: 'Adjugé !' }), enjeu, note, actions);
    panneau.hidden = false;
    panneau.querySelector('h3').focus({ preventScroll: true });
  }

  function lancerDefi() {
    defi = { i: 0, bonnes: 0, vue: false, resultats: [] };
    dire([{ fort: `Le défi : ${challenger.mise} bonnes réponses au moins.` }], 'pense', 'Je vous écoute.');
    dessinerDefi(true);
  }

  function dessinerDefi(focaliser) {
    const B = challenger.mise;
    const puces = el(
      'p',
      { class: 'puces' },
      ...QUESTIONS.map((_, i) => {
        const r = defi.resultats[i];
        const p = el('i', { class: r === true ? 'ok' : r === false ? 'ko' : '' });
        return p;
      }),
      el('span', { texte: ` ${defi.bonnes} / ${B} requises` }),
    );
    puces.setAttribute('aria-label', `${defi.bonnes} bonnes réponses sur ${B} requises, question ${defi.i + 1} sur 5`);

    const q = QUESTIONS[defi.i];
    const carte = el(
      'div',
      { class: 'question' },
      el('p', { class: 'question__sujet', texte: `${q.theme} · ${q.sous}` }),
      el('p', { class: 'question__texte', texte: q.q }),
    );
    const actions = el('div', { class: 'demo-c__actions' });
    if (!defi.vue) {
      actions.append(el('button', { type: 'button', class: 'demo-c__action demo-c__action--plein', texte: 'Voir la réponse', onclick: () => { defi.vue = true; dessinerDefi(true); } }));
    } else {
      carte.append(el('p', { class: 'question__reponse', texte: `Réponse : ${q.a}` }));
      actions.className = 'verdicts';
      actions.append(
        el('button', { type: 'button', class: 'faux', texte: 'Faux', onclick: () => juger(false) }),
        el('button', { type: 'button', class: 'vrai', texte: 'Vrai', onclick: () => juger(true) }),
      );
    }
    panneau.replaceChildren(el('h3', { class: 'demo-c__sous-titre', tabIndex: -1, texte: `Question ${defi.i + 1} sur 5` }), puces, carte, actions);
    if (focaliser) actions.firstElementChild.focus({ preventScroll: true });
  }

  function juger(bon) {
    const B = challenger.mise;
    defi.resultats[defi.i] = bon;
    if (bon) defi.bonnes += 1;
    const restantes = QUESTIONS.length - defi.i - 1;
    if (defi.bonnes >= B) return conclure(true);
    if (defi.bonnes + restantes < B) return conclure(false);
    defi.i += 1;
    defi.vue = false;
    dessinerDefi(true);
  }

  function conclure(reussi) {
    const B = challenger.mise;
    const S = second.mise;
    const scores = { [challenger.nom]: reussi ? B : -B, [second.nom]: reussi ? -S : S };
    const posees = defi.resultats.length;
    dessinerJoueurs(scores);
    dire(
      [
        posees < QUESTIONS.length ? `Le résultat est acquis après ${posees} question${posees > 1 ? 's' : ''} : le jeu s'arrête là.` : 'Les cinq questions sont posées.',
        { fort: reussi ? `Défi tenu : vous marquez ${B}, ${second.nom} perd ${S}.` : `Défi raté : vous perdez ${B}, ${second.nom} gagne ${S}.` },
      ],
      reussi ? 'livre' : 'pense',
      reussi ? 'Parole tenue !' : 'Il fallait oser… mais pas trop.',
    );
    panneau.replaceChildren(
      el('h3', { class: 'demo-c__sous-titre', tabIndex: -1, texte: reussi ? 'Défi tenu !' : 'Défi raté.' }),
      el('div', { class: 'demo-c__actions' }, el('button', { type: 'button', class: 'demo-c__action demo-c__action--plein', texte: 'Recommencer l\u2019enchère', onclick: recommencer })),
    );
    panneau.querySelector('button').focus({ preventScroll: true });
  }

  function recommencer() {
    commencer();
    offres.querySelector('button:not(:disabled)').focus({ preventScroll: true });
  }

  offres.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mise]');
    if (!b || b.disabled) return;
    annoncer(Number(b.dataset.mise));
    if (!offres.hidden) offres.querySelector('button:not(:disabled)').focus({ preventScroll: true });
  });

  /* Les deux poses du castor, chargées une fois la page prête. */
  window.addEventListener('load', () => {
    const img = new Image();
    img.src = `${dossier}castor-livre.webp`;
  });

  commencer();
})();
