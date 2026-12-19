/* Kikoukoi — une carte jouable, comme à la table.
   Les cartes sont celles du jeu, avec leurs valeurs : c'est la valeur de l'indice qui fait le score et l'humeur du
   génie, jamais son rang (règle n° 1 du jeu). */
(() => {
  'use strict';

  const racine = document.querySelector('[data-demo-kikoukoi]');
  if (!racine) return;

  const CARTES = [
    {
      famille: 'koi',
      theme: 'Nature, Animaux & Environnement',
      reponse: 'Le panda',
      normal: [
        [10, "Mon système digestif ressemble encore à celui d'un carnivore malgré mon régime."],
        [9, "Un os de mon poignet m'aide à saisir sans être un vrai doigt."],
        [8, 'Je passe une grande partie de ma journée à manger un aliment peu énergétique.'],
        [7, 'Mes petits naissent roses, aveugles et minuscules par rapport à leur mère.'],
        [6, "Je vis naturellement dans quelques régions montagneuses d'un immense pays asiatique."],
        [5, 'Les efforts de conservation ont amélioré ma situation sans éliminer tous les risques.'],
        [4, 'Mon alimentation quotidienne repose presque entièrement sur le bambou.'],
        [3, 'Mes oreilles, mes yeux et mes membres contrastent fortement avec mon pelage clair.'],
        [2, 'Je suis un grand mammifère noir et blanc devenu symbole mondial de protection.'],
        [1, "Depuis 1961, ma silhouette noire et blanche sert d'emblème mondial au WWF."],
      ],
      rapide: [
        [10, "Mon système digestif ressemble encore à celui d'un carnivore."],
        [7, 'Mes petits naissent roses, aveugles et étonnamment minuscules.'],
        [4, 'Je mange presque toute la journée du bambou.'],
        [2, 'Mon pelage forme de grandes zones noires et blanches.'],
        [1, "Depuis 1961, ma silhouette sert d'emblème au WWF."],
      ],
    },
    {
      famille: 'kou',
      theme: 'Géographie, Voyages & Monde',
      reponse: "L'Everest",
      normal: [
        [10, 'Deux États voisins ont annoncé ensemble ma mesure officielle.'],
        [9, 'Deux langues voisines me donnent des noms bien antérieurs à mon nom occidental.'],
        [8, "Ma zone dite de la mort commence bien avant d'atteindre mon sommet."],
        [7, "Chez moi, des files d'alpinistes peuvent se former durant les rares fenêtres météo."],
        [6, "À mon point culminant, l'oxygène disponible tombe à environ un tiers de celui du niveau de la mer."],
        [5, 'Une frontière entre deux pays passe exactement sur ma crête.'],
        [4, 'Deux hommes ont réussi ma première ascension confirmée en 1953.'],
        [3, "Je domine l'Himalaya à presque huit mille neuf cents mètres."],
        [2, 'Le Népal et le Tibet se partagent mes versants.'],
        [1, 'Je suis le toit du monde, à 8 848,86 mètres.'],
      ],
      rapide: [
        [10, 'Deux États voisins ont annoncé ensemble ma mesure officielle.'],
        [7, 'Ma zone de la mort commence très haut.'],
        [4, 'Une frontière passe par mon sommet.'],
        [2, "Je domine l'Himalaya."],
        [1, 'Je suis le toit du monde à 8 848,86 mètres.'],
      ],
    },
    {
      famille: 'ki',
      theme: 'Géographie, Voyages & Monde',
      reponse: 'Christophe Colomb',
      normal: [
        [10, "J'ai défendu obstinément des chiffres que beaucoup de savants jugeaient trop optimistes."],
        [9, 'Plusieurs cours européennes ont longtemps refusé de financer ce que je proposais.'],
        [8, "Je croyais atteindre l'Asie bien après avoir traversé un océan."],
        [7, "Trois navires ont porté ma première expédition vers l'inconnu."],
        [6, 'Une île des Bahamas fut mon premier débarquement américain documenté.'],
        [5, "Je suis revenu quatre fois de l'autre côté de l'Atlantique."],
        [4, 'Je naviguais au service des souverains espagnols sans être né en Espagne.'],
        [3, 'Mon premier voyage a bouleversé durablement les échanges mondiaux.'],
        [2, "Je cherchais les Indes en partant vers l'ouest."],
        [1, 'Je suis le navigateur génois associé à la traversée de 1492.'],
      ],
      rapide: [
        [10, 'Mes calculs étaient beaucoup trop optimistes.'],
        [7, 'Trois navires ont porté ma première expédition.'],
        [4, 'Je travaillais pour les souverains espagnols.'],
        [2, "Je suis parti vers l'ouest en 1492."],
        [1, "Je cherchais les Indes en traversant l'Atlantique."],
      ],
    },
  ];

  /* Les humeurs du génie, comme dans le jeu : cinq paliers de deux en deux. */
  const pourPoints = (p) =>
    p >= 9 ? 'palier10' : p >= 7 ? 'palier8' : p >= 5 ? 'palier6' : p >= 3 ? 'palier4' : p >= 1 ? 'palier2' : 'palier0';

  const BULLES = {
    palier10: 'Facile, celle-là.',
    palier8: 'Hi hi ! Vous cherchez encore ?',
    palier6: 'Vraiment ? Personne ?',
    palier4: 'Ça devient inquiétant…',
    palier2: "Mais enfin, c'est écrit dessus !",
    palier0: 'Zzz…',
    trouve: 'Bravo ! Bien joué.',
    decu: 'Oh non… Elle était pourtant belle.',
  };

  const $ = (sel) => racine.querySelector(sel);
  const fil = $('[data-fil]');
  const puce = $('[data-famille]');
  const theme = $('[data-theme]');
  const cartouche = $('[data-cartouche]');
  const reponse = $('[data-reponse]');
  const etat = $('[data-etat]');
  const boutons = $('[data-boutons]');
  const genie = $('[data-genie]');
  const bulle = $('[data-bulle]');
  const bascule = racine.querySelectorAll('[data-rythme]');
  const dossier = genie.getAttribute('src').replace(/genie-[a-z0-9]+\.webp$/, '');

  let carte = 0;
  let rythme = 'normal';
  let k = 0;
  /* lecture · verdict · trouve · rate · personne */
  let phase = 'lecture';

  const points = (v) => `${v} point${v > 1 ? 's' : ''}`;
  const rang = (n) => (n === 1 ? 'premier' : `${n}e`);

  function bouton(texte, action, style) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `bouton ${style}`;
    b.dataset.action = action;
    b.textContent = texte;
    return b;
  }

  function rendre(animer) {
    const c = CARTES[carte];
    const indices = c[rythme];
    const v = indices[k][0];

    puce.className = `k-puce k-puce--${c.famille}`;
    puce.textContent = c.famille.toUpperCase();
    theme.textContent = c.theme;
    cartouche.style.setProperty('--famille', `var(--k-${c.famille})`);

    fil.replaceChildren(
      ...indices.map(([d, texte], i) => {
        const li = document.createElement('li');
        const pts = document.createElement('span');
        pts.className = 'k-fil__pts';
        pts.textContent = d;
        const tuile = document.createElement('span');
        tuile.className = 'k-tuile';
        if (i < k) {
          li.className = 'est-passe';
          tuile.textContent = texte;
        } else if (i === k) {
          li.className = animer ? 'est-courant vient' : 'est-courant';
          tuile.textContent = texte;
        } else {
          li.className = 'est-cache';
        }
        li.append(pts, tuile);
        return li;
      }),
    );

    const cachee = phase === 'lecture';
    cartouche.classList.toggle('est-cachee', cachee);
    reponse.textContent = cachee ? '• • •' : c.reponse;

    const indice = `Indice ${k + 1} sur ${indices.length} : ${indices[k][1]} `;
    if (phase === 'lecture') {
      etat.innerHTML = `<span class="visuellement-cache"></span>Trouvée maintenant, la réponse vaut <b>${points(v)}</b>.`;
      etat.firstChild.textContent = indice;
    } else if (phase === 'verdict') {
      etat.textContent = `C'était « ${c.reponse} ». Vous aviez bon ?`;
    } else if (phase === 'trouve') {
      const premier = indices[0][0];
      etat.innerHTML =
        `Bravo : <b>+${points(v)}</b>, au ${rang(k + 1)} indice.` +
        (k > 0 ? ` Au premier, elle en valait ${premier}.` : ' Du premier coup !');
    } else if (phase === 'rate') {
      etat.textContent = 'Raté pour cette fois. À la table, les autres auraient continué à chercher.';
    } else {
      etat.textContent = "Personne n'a trouvé : la carte ne rapporte rien.";
    }

    const avaitLeFocus = boutons.contains(document.activeElement);
    if (phase === 'lecture') {
      const dernier = k === indices.length - 1;
      boutons.replaceChildren(
        dernier
          ? bouton("Personne n'a trouvé", 'personne', 'bouton--lampe-trait')
          : bouton('Indice suivant', 'suivant', 'bouton--lampe-trait'),
        bouton("J'ai trouvé !", 'trouve', 'bouton--jade'),
      );
    } else if (phase === 'verdict') {
      boutons.replaceChildren(
        bouton('Non, raté', 'rate', 'bouton--lampe-trait'),
        bouton('Oui, trouvé', 'oui', 'bouton--jade'),
      );
    } else {
      boutons.replaceChildren(
        bouton('Rejouer la carte', 'rejouer', 'bouton--lampe-trait'),
        bouton('Carte suivante', 'autre', 'bouton--lampe'),
      );
    }
    if (avaitLeFocus) boutons.firstElementChild.focus();

    const pose =
      phase === 'trouve' ? 'trouve' : phase === 'rate' || phase === 'personne' ? 'decu' : pourPoints(v);
    genie.src = `${dossier}genie-${pose}.webp`;
    bulle.textContent = phase === 'verdict' ? 'Alors ?' : BULLES[pose];
  }

  boutons.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    let animer = false;
    switch (b.dataset.action) {
      case 'suivant':
        k += 1;
        animer = true;
        break;
      case 'trouve':
        phase = 'verdict';
        break;
      case 'oui':
        phase = 'trouve';
        break;
      case 'rate':
        phase = 'rate';
        break;
      case 'personne':
        phase = 'personne';
        break;
      case 'rejouer':
        k = 0;
        phase = 'lecture';
        animer = true;
        break;
      case 'autre':
        carte = (carte + 1) % CARTES.length;
        k = 0;
        phase = 'lecture';
        animer = true;
        break;
      default:
        return;
    }
    rendre(animer);
  });

  bascule.forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.rythme === rythme) return;
      rythme = b.dataset.rythme;
      bascule.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      k = 0;
      phase = 'lecture';
      rendre(true);
    }),
  );

  /* Les neuf poses, chargées une fois la page prête : aucune ne clignote. */
  window.addEventListener('load', () => {
    ['palier10', 'palier8', 'palier6', 'palier4', 'palier2', 'trouve', 'decu'].forEach((p) => {
      const img = new Image();
      img.src = `${dossier}genie-${p}.webp`;
    });
  });

  rendre(false);
})();
