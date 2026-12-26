/* Portique — logique de l'application.
 *
 * Plan du fichier :
 *   1. Index du corpus (cartes, œuvres, séances, thèmes)
 *   2. État enregistré dans le navigateur (localStorage)
 *   3. Petits outils : typographie, dates, icônes
 *   4. Vue Aujourd'hui
 *   5. Vue Fil (défilement vertical plein écran)
 *   6. Vue Bibliothèque
 *   7. Feuilles (thèmes, séances, œuvres, passages gardés, réglages)
 *   7 bis. Méditer (programme, séance minutée, cloche)
 *   8. Actions (un seul écouteur de clic, aiguillé par data-a)
 *   9. Démarrage et mode hors ligne
 */
(function () {
  'use strict';

  var D = window.PORTIQUE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $('#app');
  var flux = $('#flux');

  /* ------------------------------------------------------------ 1. index */
  var CARTES = {}, OEUVRES = {}, THEMES = {}, SEANCE = {}, SEANCES = [];
  D.oeuvres.forEach(function (o) {
    OEUVRES[o.id] = o;
    o.cartes.forEach(function (c) { c.o = o; CARTES[c.id] = c; });
  });
  D.themes.forEach(function (t) { THEMES[t.id] = t; });
  D.parcours.forEach(function (p) {
    p.seances.forEach(function (s) { s.p = p; s.n = SEANCES.length + 1; SEANCES.push(s); SEANCE[s.id] = s; });
  });
  var TOUTES = Object.keys(CARTES);
  // Trois parties. Une période sans champ « partie » appartient à la philosophie.
  var PARTIES = { philo: 'Philosophie', lettres: 'Lettres', culture: 'Culture' }, PER = {};
  D.periodes.forEach(function (p) { PER[p.id] = p; });
  function partieDe(o) { return PER[o.periode].partie || 'philo'; }
  function oeuvresDe(partie) { return D.oeuvres.filter(function (o) { return partieDe(o) === partie; }); }
  function cartesDe(partie) { return TOUTES.filter(function (id) { return partieDe(CARTES[id].o) === partie; }); }
  function debutsDe(partie) { return partie === 'philo' ? D.debuts : D.debutsPar[partie]; }
  function nomDe(c) { return c.n || D.auteurs[c.o.a].nom; }
  var IMGS = ['aube', 'orage', 'gloire', 'monts', 'nuit', 'crepuscule', 'temple', 'merpale', 'dunes', 'phare', 'champs', 'cime', 'portique', 'foret'];

  /* ------------------------------------------------------------ 2. état */
  var CLE = 'portique.v1';
  var E = neuf();
  function neuf() {
    return { lu: {}, garde: [], faites: {}, serie: { n: 0, jour: '' }, pas: {}, taille: 0, accent: 'terre', partie: 'philo', med: { n: {}, cloche: true },
      fil: { mode: 'seance', id: '', idx: 0, repere: '', der: {} } };
  }
  // La version 1.0 mémorisait une position. Seules ces listes ont été
  // enrichies. Leur ancien ordre permet de retrouver le même passage.
  var FIL_ORIGINE = {
    "oeuvre:aristote-ethique": ["en-1098a","en-1103b","en-1106b","en-1155a"],
    "oeuvre:epictete-manuel": ["epc-1","epc-5","epc-8","epc-17","epc-20","epc-21","epc-43","epc-48","epc-51"],
    "oeuvre:seneque-lettres": ["sen-1-1","sen-1-2","sen-2-6","sen-13-4","sen-28-1","sen-71-3","sen-104-26","sen-107-11"],
    "oeuvre:seneque-brievete": ["brev-1-3","brev-7-3","prov-5-10"],
    "oeuvre:marcaurele-pensees": ["ma-2-1","ma-2-11","ma-4-3","ma-4-49","ma-5-1","ma-5-20","ma-6-6","ma-7-59","ma-8-47","ma-10-16","ma-12-4"],
    "oeuvre:pascal-pensees": ["pas-roseau","pas-penser","pas-milieu","pas-silence","pas-chambre","pas-present","pas-coeur","pas-exces","pas-pyrenees","pas-justice","pas-embarque"],
    "oeuvre:larochefoucauld-maximes": ["lr-19","lr-26","lr-31","lr-89","lr-119","lr-218"],
    "oeuvre:rousseau-contrat": ["rou-d2","rou-1-1","rou-1-3","rou-1-4","rou-1-8"],
    "oeuvre:tocqueville-democratie": ["toc-1","toc-2"],
    "oeuvre:marx-textes": ["mar-these11","mar-manifeste","mar-conscience"],
    "oeuvre:nietzsche-gai-savoir": ["nie-270","nie-276","nie-341","nie-zar","nie-146","nie-ci8","nie-ci12"],
    "oeuvre:bergson-textes": ["ber-essai","ber-rire","ber-evol"],
    "oeuvre:alain-bonheur": ["ala-1","ala-2"],
    "theme:inquiet": ["sen-13-4","epc-5","ma-8-47","epc-8","pas-present"],
    "theme:echec": ["ma-5-20","prov-5-10","nie-ci8","epc-43","cam-s4"],
    "theme:colere": ["ma-2-1","epc-20","ma-6-6","spi-tp","lr-31"],
    "theme:mort": ["epi-125","luc-3-830","mon-1-20a","mon-1-20b","spi-4p67","brev-7-3","lr-26"],
    "theme:las": ["ma-5-1","epc-51","sen-1-1","ala-1","nie-ci12"],
    "theme:decider": ["sen-71-3","des-3a","en-1106b","pas-embarque","kan-f2"],
    "theme:commander": ["epc-17","ma-10-16","kan-f3","mq-11-4a","sx-t2","cam-p1"],
    "theme:effort": ["en-1103b","sen-104-26","spi-5p42s","nie-zar","ma-5-1","sx-c1"],
    "theme:autres": ["lr-19","lr-89","lr-119","ma-12-4","mon-1-31","nie-146"],
    "theme:liberte": ["epc-1","spi-3p2s","rou-1-8","mon-1-20b","ber-essai","kan-lum2"],
    "theme:verite": ["apo-21d","rep-515c","her-b123","des-2a","mon-2-12","pas-pyrenees","pas-exces"],
    "theme:devoir": ["kan-f1","kan-f2","kan-f3","kan-f4","rou-1-4","kan-crp"],
    "theme:bonheur": ["en-1098a","epi-131","epc-8","pas-chambre","spi-5p42","ala-2"],
    "theme:justice": ["gor-469c","rep-360c","rep-473d","pol-1253a","pas-justice","rou-1-3","mq-11-4b","toc-1","toc-2"],
    "theme:conscience": ["des-4","her-b45","pas-coeur","spi-3p6","spi-3p9s","nie-270"],
    "theme:temps": ["her-b91","sen-1-2","pas-present","ber-evol","nie-341"],
    "theme:technique": ["des-6","des-2b","mar-conscience","mar-these11","sx-t1"],
    "theme:histoire": ["heg-chouette","heg-passion","heg-rationnel","mar-manifeste","rou-d2","cam-n1"]
  };

  function reprendreFil(src) {
    var fil = E.fil;
    if (!fil.id || !src.fil) return;
    var cartes = paquet(fil.mode, fil.id).cartes;
    var position = Number.isInteger(fil.idx) ? fil.idx : 0;
    var repere = src.fil.repere;
    if (typeof repere !== 'string') {
      var avant = FIL_ORIGINE[fil.mode + ':' + fil.id] || cartes;
      repere = position === avant.length + 1 ? 'fin' : (avant[position - 1] || '');
    }
    fil.repere = repere;
    fil.idx = repere === 'fin' ? cartes.length + 1 : cartes.indexOf(repere) + 1;
  }

  function fusionner(src) {
    if (!src || typeof src !== 'object') return;
    Object.keys(E).forEach(function (k) {
      if (src[k] === undefined || src[k] === null) return;
      if (Array.isArray(E[k])) { if (Array.isArray(src[k])) E[k] = src[k]; }
      else if (typeof E[k] === 'object') { if (typeof src[k] === 'object') Object.assign(E[k], src[k]); }
      else E[k] = src[k];
    });
    // on ne garde que des identifiants qui existent encore dans le corpus
    E.garde = E.garde.filter(function (id) { return CARTES[id]; });
    if (!E.fil.der) E.fil.der = {};
    reprendreFil(src);
  }
  function charger(chaud) {
    try { var s = localStorage.getItem(CLE); if (s) fusionner(JSON.parse(s)); } catch (e) { /* stockage indisponible */ }
    if (chaud && chaud.E) fusionner(chaud.E);
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) { /* on continue en mémoire */ }
  }

  /* ------------------------------------------------------------ 3. outils */
  function typo(s) {
    return s.replace(/'/g, '\u2019')
      .replace(/ ([;:!?»])/g, '\u00a0$1')
      .replace(/« /g, '«\u00a0')
      .replace(/ – /g, '\u00a0– ');
  }
  function texte(c) {
    return c.t.indexOf('\n') < 0 ? T(c.t) : c.t.split('\n').map(function (v) { return '<span class="v">' + T(v) + '</span>'; }).join('');
  }
  function enLigne(t) { return T(t.replace(/\n/g, ' / ')); }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function T(s) { return esc(typo(s)); }
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' '); }
  function bg(nom) { return 'style="background-image:url(img/' + nom + '.webp)"'; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function auj() { return iso(new Date()); }
  function hier() { var d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)); }
  function numJour() { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }

  // Mélange reproductible : la pensée du jour change chaque jour, dans un ordre fixe.
  function melange(liste, graine) {
    var a = liste.slice(), t = graine >>> 0;
    function alea() {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(alea() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }
  var COURTES = melange(cartesDe('philo').filter(function (id) { return !CARTES[id].k && CARTES[id].t.length <= 150; }).sort(), 1637);
  var LETTRES = melange(cartesDe('lettres').sort(), 1944), CULTURE = melange(cartesDe('culture').sort(), 1582);
  function duJour(liste) { return CARTES[liste[numJour() % liste.length]]; }
  function penseeDuJour() { return CARTES[COURTES[numJour() % COURTES.length]]; }
  function seanceDuJour() {
    for (var i = 0; i < SEANCES.length; i++) if (!E.faites[SEANCES[i].id]) return SEANCES[i];
    return SEANCES[numJour() % SEANCES.length];
  }
  function auteursDe(ids) {
    var vus = [];
    ids.forEach(function (id) { var n = nomDe(CARTES[id]); if (vus.indexOf(n) < 0) vus.push(n); });
    return vus.length > 3 ? vus.slice(0, 3).join(', ') + '…' : vus.join(', ');
  }
  function minutes(ids) {
    var mots = 0;
    ids.forEach(function (id) { mots += (CARTES[id].t + ' ' + CARTES[id].g).split(' ').length; });
    return Math.max(2, Math.round(mots / 110));
  }
  function pl(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
  function luDans(ids) { return ids.filter(function (id) { return E.lu[id]; }).length; }
  function idsDe(o) { return o.cartes.map(function (c) { return c.id; }); }
  function serieVisible() { return (E.serie.jour === auj() || E.serie.jour === hier()) ? E.serie.n : 0; }
  function compterSerie() {
    var j = auj();
    if (E.serie.jour === j) return;
    E.serie.n = E.serie.jour === hier() ? E.serie.n + 1 : 1;
    E.serie.jour = j;
  }

  function svg(d, plein) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" ' + (plein ? 'fill="currentColor"' :
      'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') + '>' + d + '</svg>';
  }
  var I = {
    soleil: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>'),
    fil: svg('<rect x="4.5" y="8.5" width="15" height="12" rx="2.5"/><path d="M7.5 5.5h9M10 2.8h4"/>'),
    portique: svg('<path d="M3 9.5 12 4l9 5.5M4.5 9.5h15M6.8 9.5V18M12 9.5V18M17.2 9.5V18M5 18h14M3.5 20.5h17"/>'),
    flamme: svg('<path d="M12 2c.5 3.2-1.5 4.8-3 6.6-1.4 1.7-2.5 3.4-2.5 5.9a5.5 5.5 0 0 0 11 0c0-2.2-1-3.8-2.2-5.2-.2 1.3-.8 2.2-1.8 2.8C14 8.5 13.5 5 12 2z"/>', true),
    reglages: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/>'),
    signet: svg('<path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-4.2L6 21V4.5a1 1 0 0 1 1-1z"/>'),
    agrandir: svg('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>'),
    mediter: svg('<circle cx="12" cy="5.6" r="2.6"/><path d="M12 10.6c-2.7 0-4 1.7-4.4 6.2M12 10.6c2.7 0 4 1.7 4.4 6.2M4 19.6c3 .9 5.6-1.9 8-1.9s5 2.8 8 1.9"/>'),
    loupe: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    droite: svg('<path d="m9 5 7 7-7 7"/>'),
    gauche: svg('<path d="m15 5-7 7 7 7"/>'),
    bas: svg('<path d="m5 9 7 7 7-7"/>'),
    haut: svg('<path d="m5 15 7-7 7 7"/>'),
    coche: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    lire: '<svg viewBox="0 0 12 12" aria-hidden="true" fill="currentColor"><path d="M2.5 1.2v9.6L10.5 6z"/></svg>'
  };

  function btGarder(id, rond) {
    var on = E.garde.indexOf(id) >= 0;
    if (rond) return '<button class="rond' + (on ? ' on' : '') + '" data-a="garder" data-id="' + id + '" aria-pressed="' + on + '" aria-label="Garder ce passage">' + I.signet + '</button>';
    return '<button class="bt' + (on ? ' on' : '') + '" data-a="garder" data-id="' + id + '" aria-pressed="' + on + '">' + I.signet + '<span>' + (on ? 'Gardé' : 'Garder') + '</span></button>';
  }
  function fleches() {
    return '<div class="fleches"><button data-a="rail" data-d="-1" aria-label="Précédent">' + I.gauche + '</button><button data-a="rail" data-d="1" aria-label="Suivant">' + I.droite + '</button></div>';
  }
  function vignTheme(t) {
    return '<button class="img vign" data-a="theme" data-id="' + t.id + '" ' + bg(t.img) + '><b>' + T(t.titre) + '</b><span class="lire">' + I.lire + 'Lire</span></button>';
  }
  function vignOeuvre(o) {
    return '<button class="img vign" data-a="oeuvre" data-id="' + o.id + '" ' + bg(o.img) + '><small>' + T(D.auteurs[o.a].nom) + '</small><b>' + T(o.titre) + '</b></button>';
  }

  var toastT;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 1900);
  }

  /* ------------------------------------------------------------ 4. Aujourd'hui */
  var horsLigne = false;
  var installee = navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);

  function rendreAuj() {
    var p = penseeDuJour(), s = seanceDuJour();
    var d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    var nFaites = Object.keys(E.faites).length;
    var pas = [
      { fait: nFaites > 0, t: 'Fais ta première séance', s: 'Trois minutes, cinq passages.', a: 'data-a="seance" data-id="' + s.id + '"' },
      { fait: !!E.pas.theme, t: 'Choisis ce que tu vis', s: 'L’inquiétude, la peur, l’échec, l’effort.', a: 'data-a="themes"' },
      { fait: E.garde.length > 0 || !!E.pas.garde, t: 'Garde un passage', s: 'Tu le retrouveras dans la Bibliothèque.', a: 'data-a="onglet" data-v="fil"' }
    ];
    var tousFaits = pas.every(function (x) { return x.fait; });
    var vie = D.themes.filter(function (t) { return t.g !== 'notions' && t.g !== 'lettres'; });
    var notions = D.themes.filter(function (t) { return t.g === 'notions'; });

    $('#vue-auj').innerHTML =
      '<header class="tete"><div class="marque">' + I.portique + 'PORTIQUE</div><div class="droite">' +
        '<span class="puce" title="Jours de suite" aria-label="' + serieVisible() + ' jours de suite">' + I.flamme + serieVisible() + '</span>' +
        '<button class="rond" data-a="reglages" aria-label="Réglages">' + I.reglages + '</button></div></header>' +
      '<p class="date">' + esc(d.charAt(0).toUpperCase() + d.slice(1)) + '</p><h1>Aujourd’hui</h1>' +

      '<section class="pensee"><blockquote class="q">' + T(p.t) + '</blockquote><div class="ligne">' +
        '<p class="ref">' + T(nomDe(p) + ' · ' + p.r) + '</p><div class="ronds">' +
        '<button class="rond" data-a="oeuvre" data-id="' + p.o.id + '" data-c="' + p.id + '" aria-label="Ouvrir ce passage en grand">' + I.agrandir + '</button>' +
        btGarder(p.id, true) + '</div></div></section>' +

      '<section class="img grande" ' + bg(s.img) + '><p class="sur">' + (E.faites[s.id] ? 'À refaire' : 'Séance du jour') + ' · ' + T(s.p.titre) + '</p>' +
        '<h2>' + T(s.titre) + '</h2><p class="sous">' + T(auteursDe(s.cartes)) + ' · ' + minutes(s.cartes) + ' min</p>' +
        '<button class="plein" data-a="seance" data-id="' + s.id + '">' + I.lire + 'Commencer</button></section>' +

      (installee ? '' : '<button type="button" class="astuce" data-a="installer"><img src="icons/icon-180.png" width="38" height="38" alt=""><b>Installer Portique sur l’iPhone</b></button>') +

      (tousFaits ? '' : '<section class="sec"><div class="sec-t"><h3>Premiers pas</h3>' + fleches() + '</div><div class="rail" tabindex="0">' +
        pas.map(function (x, i) {
          return '<button class="pas' + (x.fait ? ' fait' : '') + '" ' + x.a + '><span class="n">' + (x.fait ? '✓' : i + 1) + '</span><b>' + x.t + '</b><span>' + x.s + '</span></button>';
        }).join('') + '</div></section>') +

      '<section class="sec"><div class="sec-t"><h3>Pour ce que tu vis</h3><button class="lien" data-a="themes">Tout voir</button></div>' +
        '<div class="rail" tabindex="0">' + vie.map(vignTheme).join('') + '</div></section>' +

      '<section class="sec"><div class="sec-t"><h3>Aussi aujourd’hui</h3></div><div class="liste">' +
        [['Lettres', duJour(LETTRES)], ['Culture générale', duJour(CULTURE)]].map(function (x) {
          var c = x[1];
          return '<button class="trouve" data-a="oeuvre" data-id="' + c.o.id + '" data-c="' + c.id + '"><span class="etiq">' + x[0] + '</span><blockquote class="q">' +
            enLigne(c.t.length > 210 ? c.t.slice(0, 206).replace(/\s+\S*$/, '') + '…' : c.t) + '</blockquote><p class="ref">' + T(nomDe(c) + ' · ' + c.r) + '</p></button>';
        }).join('') + '</div></section>' +

      '<section class="sec"><div class="sec-t"><h3>Parcours</h3><button class="lien" data-a="seances">Tout voir</button></div><div class="rail" tabindex="0">' +
        D.parcours.map(function (pc) {
          var f = pc.seances.filter(function (x) { return E.faites[x.id]; }).length;
          return '<button class="img vign large" data-a="parcours" data-id="' + pc.id + '" ' + bg(pc.img) + '><small>' + pc.seances.length + ' séances · ' + T(pc.sous) + '</small><b>' + T(pc.titre) + '</b>' +
            '<div class="jauge"><i style="width:' + Math.round(100 * f / pc.seances.length) + '%"></i></div></button>';
        }).join('') + '</div></section>' +

      '<section class="sec"><div class="sec-t"><h3>Notions</h3></div><div class="notions">' +
        notions.map(function (t) { return '<button data-a="theme" data-id="' + t.id + '">' + T(t.titre) + '</button>'; }).join('') + '</div></section>' +

      '<p class="pied">Portique ' + D.version + ' · ' + cartesDe('philo').length + ' passages de philosophie, ' + cartesDe('lettres').length + ' de lettres, ' + cartesDe('culture').length + ' repères</p>';
  }

  /* ------------------------------------------------------------ 5. Fil */
  var P = null;   // paquet affiché : { mode, id, titre, cartes, n, i }

  function paquet(mode, id) {
    var p;
    if (mode === 'oeuvre') {
      var o = OEUVRES[id] || OEUVRES[D.debuts[0]], a = D.auteurs[o.a];
      var fr = oeuvresDe(partieDe(o)), sv = fr[(fr.indexOf(o) + 1) % fr.length], cult = partieDe(o) === 'culture';
      p = { mode: mode, id: o.id, sur: a.nom + ' · ' + a.dates, titre: o.titre, sous: o.date + ' · ' + o.cartes.length + ' passages', img: o.img,
        cartes: idsDe(o), repere: { idee: a.idee, signe: a.signe, note: o.note, t1: cult ? 'L\'essentiel' : 'Idée directrice', t2: cult ? 'Pour retenir' : 'Pour le reconnaître' },
        fin: { sur: 'Fin des passages', h: a.nom + ' en une phrase', retenir: a.idee, memo: (cult ? 'Pour retenir : ' : 'Pour le reconnaître : ') + a.signe.charAt(0).toLowerCase() + a.signe.slice(1),
          bts: [['oeuvre', sv.id, (cult ? 'Sujet suivant : ' : 'Œuvre suivante : ') + D.auteurs[sv.a].nom], ['onglet-bib', '', 'Bibliothèque']] } };
    } else if (mode === 'theme') {
      var t = THEMES[id] || D.themes[0];
      var g = D.groupes.filter(function (x) { return x.id === t.g; })[0];
      p = { mode: mode, id: t.id, sur: g.titre, titre: t.titre, sous: auteursDe(t.cartes) + ' · ' + t.cartes.length + ' passages', img: t.img, cartes: t.cartes,
        fin: { sur: 'Fin du thème', h: t.titre, retenir: 'Garde le passage qui t’a parlé : il t’attendra dans la Bibliothèque, sous « Mes passages ».', memo: '',
          bts: [['themes', '', 'Un autre thème'], ['onglet-auj', '', 'Retour à Aujourd’hui']] } };
    } else {
      var s = SEANCE[id] || seanceDuJour();
      var suiv = SEANCES[s.n % SEANCES.length];
      p = { mode: 'seance', id: s.id, sur: 'Séance ' + s.n + ' sur ' + SEANCES.length + ' · ' + s.p.titre, titre: s.titre,
        sous: auteursDe(s.cartes) + ' · ' + minutes(s.cartes) + ' min', img: s.img, cartes: s.cartes,
        fin: { sur: 'Séance terminée', h: 'À retenir', retenir: s.retenir, memo: s.memo,
          bts: [['seance', suiv.id, 'Séance suivante : ' + suiv.titre], ['onglet-auj', '', 'Retour à Aujourd’hui']] } };
    }
    p.n = p.cartes.length + 2;
    p.i = -1;
    return p;
  }

  // Image d'une carte : celle qu'elle impose, sinon un choix stable qui évite deux fonds identiques de suite.
  function imageDe(c, precedente) {
    if (c.i) return c.i;
    var h = 0, k;
    for (k = 0; k < c.id.length; k++) h = (h * 31 + c.id.charCodeAt(k)) >>> 0;
    var im = IMGS[h % IMGS.length];
    if (im === precedente) im = IMGS[(h + 5) % IMGS.length];
    return im;
  }

  function diaCarte(id, im) {
    var c = CARTES[id], idee = c.k === 'idee', n = c.t.length;
    var cl = c.t.indexOf('\n') >= 0 ? 'vers' : c.k ? 'idee' : n <= 80 ? 'c' : n > 175 ? 'l' : '';
    return '<section class="dia carte" data-id="' + id + '"><div class="fond" ' + bg(im) + '></div><div class="voile"></div><div class="dans">' +
      (idee ? '<span class="etiq">Idée résumée, sans citation</span>' : '') +
      '<blockquote class="q ' + cl + '">' + texte(c) + '</blockquote>' +
      '<p class="ref">' + T(nomDe(c) + ' · ' + c.r) + '</p>' +
      '<div class="glose"><span>En clair</span><p>' + T(c.g) + '</p></div>' +
      '<div class="actes">' + btGarder(id) + '</div>' +
      '</div></section>';
  }

  function rendreFil() {
    P = paquet(E.fil.mode, E.fil.id);
    E.fil.mode = P.mode; E.fil.id = P.id; E.fil.der[P.mode] = P.id;
    var h = '<section class="dia couv"><div class="fond" ' + bg(P.img) + '></div><div class="voile"></div><div class="dans">' +
      '<p class="sur">' + T(P.sur) + '</p><h2>' + T(P.titre) + '</h2><p class="sous">' + T(P.sous) + '</p>' +
      (P.repere ? '<div class="repere"><p><b>' + T(P.repere.t1) + '</b>' + T(P.repere.idee) + '</p><p><b>' + T(P.repere.t2) + '</b>' + T(P.repere.signe) + '</p><p><i>' + T(P.repere.note) + '</i></p></div>' : '') +
      '</div><div class="glisse">' + I.haut + 'Glisse vers le haut</div></section>';
    var prec = P.img;
    P.cartes.forEach(function (id) { var im = imageDe(CARTES[id], prec); prec = im; h += diaCarte(id, im); });
    var f = P.fin;
    h += '<section class="dia fin"><div class="fond" ' + bg(P.img) + '></div><div class="voile"></div><div class="dans">' +
      '<div class="grecque"></div><p class="sur" style="margin-top:18px">' + T(f.sur) + '</p><h2>' + T(f.h) + '</h2>' +
      '<p class="retenir">' + T(f.retenir) + '</p>' + (f.memo ? '<p class="memo">' + T(f.memo) + '</p>' : '') +
      f.bts.map(function (b, k) {
        return '<button class="plein' + (k ? ' sobre' : '') + '" data-a="' + b[0] + '" data-id="' + b[1] + '">' + T(b[2]) + '</button>';
      }).join('') + '</div></section>';
    flux.innerHTML = h;

    $('#choix-titre').textContent = typo(P.titre);
    Array.prototype.forEach.call(document.querySelectorAll('#vue-fil .segments button'), function (b) {
      var on = b.getAttribute('data-m') === P.mode;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on);
    });
    var i = Math.max(0, Math.min(P.n - 1, E.fil.idx || 0));
    flux.scrollTop = i * flux.clientHeight;
    surDia(i);
  }

  // Appelée quand une diapositive devient la diapositive courante.
  function surDia(i) {
    if (!P) return;
    i = Math.max(0, Math.min(P.n - 1, i));
    if (i === P.i) return;
    P.i = i; E.fil.idx = i;
    E.fil.repere = i === P.n - 1 ? 'fin' : (P.cartes[i - 1] || '');
    var k = i - 1;
    if (k >= 0 && k < P.cartes.length) E.lu[P.cartes[k]] = 1;
    if (i === P.n - 1) {
      if (P.mode === 'seance' && !E.faites[P.id]) E.faites[P.id] = auj();
      compterSerie();
    }
    $('#fil-rang .piste i').style.height = Math.round(100 * i / (P.n - 1)) + '%';
    $('#fil-rang small').textContent = (i + 1) + ' / ' + P.n;
    sauver();
  }

  function ouvrirFil(mode, id, carteId) {
    fermerFeuille();
    if (mode === 'oeuvre' && OEUVRES[id]) E.partie = partieDe(OEUVRES[id]);
    E.fil.mode = mode; E.fil.id = id; E.fil.idx = 0;
    onglet('fil', true);
    if (carteId) {
      var ids = paquet(mode, id).cartes, k = ids.indexOf(carteId);
      E.fil.idx = k >= 0 ? k + 1 : 0;
    }
    rendreFil();
  }

  var tic = 0;
  flux.addEventListener('scroll', function () {
    if (tic) return;
    tic = requestAnimationFrame(function () {
      tic = 0;
      var h = flux.clientHeight;
      if (h) surDia(Math.round(flux.scrollTop / h));
    });
  }, { passive: true });
  flux.addEventListener('keydown', function (e) {
    var d = (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') ? 1 : (e.key === 'ArrowUp' || e.key === 'PageUp') ? -1 : 0;
    if (!d || !P) return;
    e.preventDefault();
    flux.scrollTo({ top: (P.i + d) * flux.clientHeight, behavior: 'smooth' });
  });
  // La fenêtre peut changer de hauteur (rotation, ajustement d'iOS au lancement) : on recale le passage affiché.
  function recaler() { if (P && onglets.courant === 'fil') flux.scrollTop = P.i * flux.clientHeight; }
  window.addEventListener('resize', recaler);

  /* ------------------------------------------------------------ 6. Bibliothèque */
  var INDEX = null;
  function chercher(q) {
    if (!INDEX) INDEX = TOUTES.map(function (id) {
      var c = CARTES[id];
      return [id, norm(c.t + ' ' + c.r + ' ' + nomDe(c) + ' ' + c.o.titre)];
    });
    var mots = norm(q).split(/\s+/).filter(Boolean);
    return INDEX.filter(function (x) { return mots.every(function (m) { return x[1].indexOf(m) >= 0; }); }).map(function (x) { return x[0]; });
  }

  function choixPartie() {
    return '<div class="segments large" role="tablist" aria-label="Partie">' + Object.keys(PARTIES).map(function (k) {
      return '<button role="tab" data-a="partie" data-id="' + k + '" class="' + (k === E.partie ? 'on' : '') + '" aria-selected="' + (k === E.partie) + '">' + PARTIES[k] + '</button>';
    }).join('') + '</div>';
  }
  function periodesDe(partie, avecQuestion) {
    return D.periodes.filter(function (pe) { return (pe.partie || 'philo') === partie; }).map(function (pe) {
      return (avecQuestion ? '<section class="periode"><h3>' + T(pe.titre) + '</h3><p class="question">' + T(pe.question) + '</p>' : '<section><h3>' + T(pe.titre) + '</h3>') +
        '<div class="liste">' + D.oeuvres.filter(function (o) { return o.periode === pe.id; }).map(rangOeuvre).join('') + '</div></section>';
    }).join('');
  }
  function rangOeuvre(o) {
    var ids = idsDe(o), lu = luDans(ids), tout = lu === ids.length;
    return '<button class="rang" data-a="oeuvre" data-id="' + o.id + '"><span class="l"><b>' + T(D.auteurs[o.a].nom) + '</b><span>' + T(o.titre) + '</span></span>' +
      '<span class="r' + (tout ? ' tout' : '') + '">' + (tout ? 'Lu' : lu + ' / ' + ids.length) + '</span>' + I.droite + '</button>';
  }

  function rendreBib() {
    var v = $('#vue-bib');
    if (!v.firstChild) {
      v.innerHTML = '<header class="tete"><h1 style="margin:0">Bibliothèque</h1><button class="puce" data-a="mes">' + I.signet + '<span id="nb-garde"></span></button></header>' +
        '<label class="champ">' + I.loupe + '<input id="q-bib" type="search" placeholder="Auteur, œuvre ou mot" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Chercher dans la bibliothèque"></label>' +
        '<div id="bib-corps"></div>';
      $('#q-bib').addEventListener('input', majBib);
    }
    majBib();
  }

  function majBib() {
    $('#nb-garde').textContent = 'Mes passages' + (E.garde.length ? ' · ' + E.garde.length : '');
    var q = $('#q-bib').value.trim(), corps = $('#bib-corps');
    if (q.length >= 2) {
      var r = chercher(q);
      corps.innerHTML = r.length ? '<p class="vide" style="margin-bottom:12px">' + r.length + (r.length > 1 ? ' passages' : ' passage') + '</p><div class="liste">' +
        r.slice(0, 40).map(function (id) {
          var c = CARTES[id];
          return '<button class="trouve" data-a="oeuvre" data-id="' + c.o.id + '" data-c="' + id + '"><blockquote class="q">' + enLigne(c.t.length > 150 ? c.t.slice(0, 148) + '…' : c.t) + '</blockquote>' +
            '<p class="ref">' + T(nomDe(c) + ' · ' + c.r) + '</p></button>';
        }).join('') + '</div>' : '<p class="vide">Aucun passage ne contient « ' + esc(q) + ' ». Essaie un nom d’auteur ou un mot plus court.</p>';
      return;
    }
    var toutes = cartesDe(E.partie), lus = luDans(toutes), pct = lus ? Math.max(1, Math.round(100 * lus / toutes.length)) : 0;
    var nF = Object.keys(E.faites).length;
    var rep = OEUVRES[E.fil.der.oeuvre];
    if (!rep || partieDe(rep) !== E.partie) rep = OEUVRES[debutsDe(E.partie)[0]];
    var repIds = idsDe(rep), repLu = luDans(repIds);
    var suite = repIds.filter(function (id) { return !E.lu[id]; })[0] || '';
    corps.innerHTML = choixPartie() +
      '<section class="avance"><p><span class="gros">' + pct + ' %</span><span class="mots">' + { philo: 'du corpus lu', lettres: 'des pages lues', culture: 'des repères lus' }[E.partie] + '</span></p><div class="jauge"><i style="width:' + pct + '%"></i></div>' +
        '<small>' + pl(lus, 'passage', 'passages') + ' sur ' + toutes.length + (E.partie === 'philo' ? ' · ' + pl(nF, 'séance', 'séances') + ' sur ' + SEANCES.length : '') + '</small></section>' +
      '<section class="img grande" style="min-height:300px;background-image:url(img/' + rep.img + '.webp)"><p class="sur">' + (repLu ? 'Reprendre' : 'Pour commencer') + ' · ' + T(D.auteurs[rep.a].nom) + '</p>' +
        '<h2>' + T(rep.titre) + '</h2><p class="sous">' + repLu + ' / ' + pl(repIds.length, 'passage lu', 'passages lus') + '</p>' +
        '<button class="plein" data-a="oeuvre" data-id="' + rep.id + '" data-c="' + suite + '">' + I.lire + (repLu && suite ? 'Continuer' : 'Ouvrir') + '</button></section>' +
      '<section class="sec"><div class="sec-t"><h3>Par où commencer</h3>' + fleches() + '</div><div class="rail" tabindex="0">' +
        debutsDe(E.partie).map(function (id) { return vignOeuvre(OEUVRES[id]); }).join('') + '</div></section>' +
      (E.partie === 'lettres' ? '<section class="sec"><div class="sec-t"><h3>Grandes pensées</h3>' + fleches() + '</div><div class="rail" tabindex="0">' +
        D.themes.filter(function (t) { return t.g === 'lettres'; }).map(vignTheme).join('') + '</div></section>' : '') +
      periodesDe(E.partie, true) +
      '<div class="grecque" style="margin-top:36px"></div>';
  }

  /* ------------------------------------------------------------ 7. feuilles */
  var avantFeuille = null;
  function ouvrirFeuille(titre, html) {
    avantFeuille = document.activeElement;
    $('#f-titre').textContent = titre;
    var c = $('#f-corps'); c.innerHTML = html; c.scrollTop = 0;
    app.classList.add('feuille');
    $('#feuille .fermer').focus({ preventScroll: true });
  }
  function fermerFeuille() {
    if (!app.classList.contains('feuille')) return;
    app.classList.remove('feuille');
    if (avantFeuille && avantFeuille.focus && document.contains(avantFeuille)) avantFeuille.focus({ preventScroll: true });
  }

  function feuilleThemes() {
    var h = '<label class="champ" style="margin-top:4px">' + I.loupe + '<input id="q-theme" type="search" placeholder="Peur, effort, liberté…" autocomplete="off" aria-label="Filtrer les thèmes"></label>';
    D.groupes.forEach(function (g) {
      h += '<div data-groupe><h3>' + T(g.titre) + '</h3><div class="grille">' +
        D.themes.filter(function (t) { return t.g === g.id; }).map(vignTheme).join('') + '</div></div>';
    });
    ouvrirFeuille('Pour ce que tu vis', h);
    $('#q-theme').addEventListener('input', function () {
      var q = norm(this.value.trim());
      Array.prototype.forEach.call(document.querySelectorAll('#f-corps [data-groupe]'), function (gr) {
        var vus = 0;
        Array.prototype.forEach.call(gr.querySelectorAll('.vign'), function (b) {
          var t = THEMES[b.getAttribute('data-id')];
          var ok = !q || norm(t.titre + ' ' + auteursDe(t.cartes)).indexOf(q) >= 0;
          b.hidden = !ok; if (ok) vus++;
        });
        gr.hidden = !vus;
      });
    });
  }

  function feuilleSeances() {
    var h = '';
    D.parcours.forEach(function (p) {
      h += '<h3>' + T(p.titre) + '</h3><p class="gris" style="margin:-6px 0 10px">' + T(p.sous) + '</p><div class="liste">' +
        p.seances.map(function (s) {
          var f = !!E.faites[s.id];
          return '<button class="rang" data-a="seance" data-id="' + s.id + '"><span class="no">' + s.n + '</span><span class="l"><b>' + T(s.titre) + '</b><span>' + T(auteursDe(s.cartes)) + '</span></span>' +
            '<span class="r' + (f ? ' tout' : '') + '">' + (f ? 'Faite' : minutes(s.cartes) + ' min') + '</span>' + I.droite + '</button>';
        }).join('') + '</div>';
    });
    ouvrirFeuille('Séances', h);
  }

  function feuilleOeuvres() {
    if (P && P.mode === 'oeuvre') E.partie = partieDe(OEUVRES[P.id]);
    ouvrirFeuille('Œuvres', choixPartie() + periodesDe(E.partie));
  }

  function texteDe(id) {
    var c = CARTES[id];
    if (c.k === 'fait') return typo(c.t) + '\n— ' + typo(c.r);
    return c.k === 'idee' ? typo(c.t) + '\n— ' + typo(nomDe(c) + ', ' + c.r.charAt(0).toLowerCase() + c.r.slice(1)) + ' (résumé)'
      : '«\u00a0' + typo(c.t) + '\u00a0»\n— ' + typo(nomDe(c) + ', ' + c.r);
  }

  function feuilleMes() {
    var h;
    if (!E.garde.length) {
      h = '<div class="bloc"><p>Aucun passage gardé pour l’instant.</p><p class="gris">Dans le Fil, touche « Garder » sous un passage : il viendra se ranger ici.</p></div>';
    } else {
      h = '<div class="paire" style="margin:4px 0 14px"><button class="petit" data-a="copier-tout">Tout copier</button></div>' +
        E.garde.slice().reverse().map(function (id) {
          var c = CARTES[id];
          return '<div class="bloc"><blockquote class="q">' + texte(c) + '</blockquote><p class="ref">' + T(nomDe(c) + ' · ' + c.r) + '</p>' +
            '<div class="paire"><button class="petit" data-a="oeuvre" data-id="' + c.o.id + '" data-c="' + id + '">Ouvrir</button>' +
            '<button class="petit danger" data-a="retirer" data-id="' + id + '">Retirer</button></div></div>';
        }).join('');
    }
    ouvrirFeuille('Mes passages', h);
  }

  function etatHorsLigne() {
    return '<p role="status" class="etat' + (horsLigne ? ' ok' : '') + '">' +
      (horsLigne ? (installee ? 'Installée et prête sans réseau' : 'Prête sans réseau dans ce navigateur') : 'Mode en ligne') + '</p>' +
      '<p class="gris">' + (horsLigne ? 'Les textes et les illustrations sont enregistrés sur cet appareil.'
        : 'Garde cette page ouverte avec du réseau pendant le téléchargement. Si le message persiste, relance Portique avec une connexion.') + '</p>';
  }

  function feuilleInstallation() {
    ouvrirFeuille('Installer Portique',
      '<div class="installation-qr"><img src="installation.png" width="205" height="205" alt="Code QR pour ouvrir Portique sur iPhone">' +
      '<p class="gris">Scanne ce code avec l’appareil photo de l’iPhone.</p></div>' +
      '<h3>Dans Safari sur l’iPhone</h3><div class="bloc"><ol>' +
      '<li>Ouvre Portique dans Safari.</li>' +
      '<li>Touche <b>Partager</b>, dans le menu <b>…</b> si nécessaire.</li>' +
      '<li>Choisis <b>Sur l’écran d’accueil</b>.</li>' +
      '<li>Active <b>Ouvrir comme app web</b> si proposé, puis touche <b>Ajouter</b>.</li></ol></div>' +
      '<h3>Pour lire sans réseau</h3><div class="bloc"><p>Ouvre la nouvelle icône avec Internet. Dans les réglages de Portique, attends la mention « Installée et prête sans réseau ».</p>' +
      '<p class="gris">Les favoris et la progression restent sur cet appareil. Commence ta lecture depuis l’icône.</p></div>' +
      '<button class="plein" data-a="fermer">Ouvrir Portique</button>');
  }

  function feuilleReglages() {
    var tailles = ['Normale', 'Grande', 'Très grande'];
    ouvrirFeuille('Réglages',
      '<h3>Lecture</h3><div class="bloc"><p>Taille du texte : <b id="nom-taille">' + tailles[E.taille] + '</b></p>' +
        '<div class="paire"><button class="petit" data-a="taille" data-d="-1" aria-label="Réduire le texte">A −</button><button class="petit" data-a="taille" data-d="1" aria-label="Agrandir le texte">A +</button></div></div>' +
      '<div class="bloc"><p>Couleur d’accent : <b id="nom-accent">' + accentCourant().nom + '</b></p><div class="pastilles">' +
        ACCENTS.map(function (a) {
          return '<button class="pastille' + (a.id === E.accent ? ' on' : '') + '" data-a="accent" data-id="' + a.id + '" style="background:' + a.c + '" aria-label="' + a.nom + '" aria-pressed="' + (a.id === E.accent) + '"></button>';
        }).join('') + '</div></div>' +

      '<h3>Portique ' + D.version + ' · Hors ligne</h3><div class="bloc"><div id="etat-local">' + etatHorsLigne() + '</div>' +
        '<div class="paire"><button class="petit" data-a="actualiser">Vérifier la mise à jour</button>' +
        (installee ? '' : '<button class="petit" data-a="installer">Installer sur l’iPhone</button>') + '</div></div>' +

      '<h3>Progression</h3><div class="bloc"><p>' + pl(luDans(TOUTES), 'passage lu', 'passages lus') + ', ' + pl(Object.keys(E.faites).length, 'séance faite', 'séances faites') + ', ' + pl(E.garde.length, 'passage gardé', 'passages gardés') + '.</p>' +
        '<p class="gris">Ces données restent sur cet appareil.</p><div class="paire" id="zone-raz"><button class="petit danger" data-a="raz">Tout remettre à zéro</button></div></div>' +

      '<h3>Sources</h3><div class="bloc"><p><b>Textes étrangers.</b> Traduits pour cette appli du grec, du latin, du chinois, du pali, du sanskrit, de l’italien, de l’espagnol, de l’anglais, de l’allemand, du russe et du danois ; les références suivent les numérotations savantes.</p>' +
        '<p><b>Textes français.</b> L’orthographe est modernisée. Certaines citations et traductions sont adaptées. Avant de citer un passage, vérifie le texte dans l’édition de référence.</p>' +
        '<p><b>Auteurs du XXe siècle.</b> Camus, Saint-Exupéry, de Gaulle, Malraux, Gary, Bloch, Orwell et les autres auteurs récents sont présentés par des résumés d’idées, signalés comme tels, sans citation.</p>' +
        '<p><b>Culture générale.</b> Des repères résumés pour l’appli. Les dates et les ordres de grandeur sont à vérifier avant de les citer.</p>' +
        '<p><b>Les « En clair ».</b> Ce sont des explications, non des paroles d’auteur : elles aident à entrer dans le texte et ne le remplacent pas.</p>' +
        '<p><b>Images.</b> Fonds peints originaux, créés pour l’appli. Police EB Garamond, licence SIL Open Font.</p></div>' +
      '<div class="grecque" style="margin-top:26px"></div>');
  }

  /* ------------------------------------------------------------ 7 bis. Méditer
   * Vue : la prochaine séance, puis les quatre paliers. Séance en cours : M.
   * Le temps est mesuré avec performance.now() et non en comptant les rafraîchissements,
   * donc il reste juste même si l'affichage saute des images.
   */
  var MED = D.meditation, SEM = {};
  MED.seances.forEach(function (s) { SEM[s.id] = s; });
  var medTheme = '';     // filtre affiché, vide = tout
  var M = null;          // séance en cours : { s, t (ms écoulées), avant, pause, i, veille }

  function faitesMed(s) { return E.med.n[s.id] || 0; }
  function du(p) { return MED.seances.filter(function (s) { return s.p === p; }); }
  function palierFini(p) { return du(p).every(function (s) { return faitesMed(s) >= MED.tours; }); }
  // Premier palier inachevé, puis, dans ce palier, la séance la moins pratiquée : les thèmes alternent.
  function prochaineMed() {
    var p = 0;
    while (p < MED.paliers.length && palierFini(p)) p++;
    var liste = p < MED.paliers.length ? du(p) : MED.seances;
    return liste.reduce(function (a, s) { return faitesMed(s) < faitesMed(a) ? s : a; });
  }
  function points(s) {
    var h = '', n = Math.min(MED.tours, faitesMed(s));
    for (var k = 0; k < MED.tours; k++) h += '<i' + (k < n ? ' class="on"' : '') + '></i>';
    return '<span class="points" role="img" aria-label="' + pl(faitesMed(s), 'fois faite', 'fois faites') + '">' + h + '</span>';
  }
  function rangMed(s) {
    return '<button class="rang" data-a="med-detail" data-id="' + s.id + '"><span class="l"><b>' + T(s.titre) + '</b><span>' + T(MED.themes[s.th]) + ' · ' + s.min + ' min</span></span>' +
      points(s) + I.droite + '</button>';
  }

  function rendreMed() {
    var s = prochaineMed(), pal = MED.paliers[s.p];
    $('#vue-med').innerHTML =
      '<header class="tete"><h1 style="margin:0">Méditer</h1><button class="rond" data-a="med-aide" aria-label="Comment pratiquer">?</button></header>' +
      '<section class="img grande" ' + bg(s.img) + '><p class="sur">Prochaine séance · ' + T(MED.themes[s.th]) + '</p><h2>' + T(s.titre) + '</h2>' +
        '<p class="sous">' + s.min + ' min · ' + T(pal.titre) + ', ' + T(pal.quand.toLowerCase()) + '</p>' +
        '<button class="plein" data-a="med-detail" data-id="' + s.id + '">' + I.lire + 'Ouvrir la séance</button></section>' +
      '<div class="notions filtres" style="margin-top:24px" role="group" aria-label="Filtrer par thème">' +
        [['', 'Tout']].concat(Object.keys(MED.themes).map(function (k) { return [k, MED.themes[k]]; })).map(function (x) {
          return '<button data-a="med-theme" data-id="' + x[0] + '" aria-pressed="' + (medTheme === x[0]) + '">' + T(x[1]) + '</button>';
        }).join('') + '</div>' +
      MED.paliers.map(function (p, k) {
        var liste = du(k).filter(function (x) { return !medTheme || x.th === medTheme; });
        return '<section class="periode"><h3>' + (k + 1) + '. ' + T(p.titre) + '</h3><p class="question">' + T(p.quand) + '</p>' +
          (medTheme ? '' : '<p class="gris" style="margin-top:4px">' + T(p.but) + '</p>') +
          '<div class="liste">' + liste.map(rangMed).join('') + '</div></section>';
      }).join('') +
      '<div class="grecque" style="margin-top:36px"></div>';
  }

  function mmss(sec) { return Math.floor(sec / 60) + ':' + pad(Math.floor(sec % 60)); }
  function boutonCloche() {
    return '<button class="petit" data-a="med-cloche" aria-pressed="' + E.med.cloche + '">Cloche : ' + (E.med.cloche ? 'oui' : 'non') + '</button>';
  }
  function feuilleMed(id) {
    var s = SEM[id];
    ouvrirFeuille(typo(s.titre),
      '<p class="gris" style="margin-top:4px">' + T(MED.themes[s.th]) + ' · ' + s.min + ' min · ' + T(MED.paliers[s.p].titre) + '</p>' +
      '<p style="margin:10px 0 16px">' + T(s.but) + '</p>' +
      '<div class="bloc"><ol class="deroule" style="padding:0;margin:0">' + s.etapes.map(function (e) {
        return '<li style="margin:0"><b>' + T(e[1]) + '</b><span>' + mmss(e[0]) + '</span></li>';
      }).join('') + '</ol></div>' +
      '<button class="plein" data-a="med-lancer" data-id="' + s.id + '">' + I.lire + 'Commencer</button>' +
      '<div class="paire" style="justify-content:center">' + boutonCloche() + '</div>');
  }
  function feuilleAideMed() {
    ouvrirFeuille('Comment pratiquer',
      '<h3>Le programme</h3><div class="bloc"><p>Huit semaines, six séances par semaine, de 3 à 15 minutes. Chaque palier compte quatre séances, à faire trois fois chacune : ce sont les trois points.</p>' +
        '<p>« Prochaine séance » alterne les thèmes et passe seule au palier suivant. Rien n’est verrouillé : tu peux ouvrir n’importe quelle séance.</p></div>' +
      '<h3>Pendant la séance</h3><div class="bloc"><p>Assis, le dos droit, le téléphone posé devant toi. À chaque cloche, ouvre les yeux, lis la consigne, puis referme-les.</p>' +
        '<p>Tu seras distrait. S’en apercevoir et revenir, c’est l’exercice.</p></div>' +
      '<h3>S’arrêter</h3><div class="bloc"><p>Si un exercice te met mal à l’aise, ouvre les yeux et arrête : ce n’est pas un échec. Jamais au volant ni dans l’eau.</p></div>');
  }

  // Cloche synthétisée : quelques partiels de bol, qui s'éteignent chacun à leur vitesse.
  var son = null;
  function preparerSon() {
    if (!E.med.cloche) return;
    try {
      // Sur iPhone, « playback » demande un son audible même si le téléphone est en mode silencieux.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      if (!son) son = new (window.AudioContext || window.webkitAudioContext)();
      if (son.state !== 'running') son.resume();
    } catch (e) { son = null; }
  }
  function cloche(retard) {
    if (!E.med.cloche || !son) return;
    var t = son.currentTime + (retard || 0) + 0.02;
    [[220, 0.20, 5.5], [596, 0.09, 3.6], [1143, 0.035, 2]].forEach(function (x) {
      var o = son.createOscillator(), g = son.createGain();
      o.frequency.value = x[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(x[1], t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + x[2]);
      o.connect(g); g.connect(son.destination);
      o.start(t); o.stop(t + x[2] + 0.1);
    });
  }
  // Garde l'écran allumé pendant la séance (iOS 18.4 ou plus récent pour une appli d'écran d'accueil).
  function veiller() {
    if (!navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function (v) {
      if (M && !M.pause) M.veille = v; else v.release();
    }).catch(function () { /* l'écran s'éteindra comme d'habitude */ });
  }
  function dormir() { if (M && M.veille) { M.veille.release().catch(function () {}); M.veille = null; } }

  function lancerMed(id) {
    var s = SEM[id];
    fermerFeuille();
    preparerSon();
    M = { s: s, t: 0, avant: performance.now(), pause: false, i: -1, veille: null,
      total: s.etapes.reduce(function (n, e) { return n + e[0]; }, 0) * 1000 };
    var p = $('#pratique');
    p.innerHTML = '<div class="fond" ' + bg(s.img) + '></div><div class="voile"></div><p class="p-haut">' + T(s.titre) + '</p>' +
      '<div class="cercle"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="piste" cx="50" cy="50" r="49"/>' +
        '<circle class="avance-c" cx="50" cy="50" r="49" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>' +
        '<div class="disque"></div><span aria-hidden="true"></span></div>' +
      '<div class="p-texte" aria-live="polite"><h2></h2><p></p></div><p class="p-temps"></p>' +
      '<div class="p-bas"><button class="bt" data-a="med-pause">Pause</button><button class="bt" data-a="med-quitter">Arrêter</button></div>';
    p.hidden = false; p.scrollTop = 0;
    p.querySelector('[data-a="med-pause"]').focus({ preventScroll: true });
    veiller();
    requestAnimationFrame(battre);
  }

  var calme = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function battre(maintenant) {
    if (!M || M.pause) return;
    M.t += Math.max(0, maintenant - M.avant); M.avant = maintenant;
    if (M.t >= M.total) { finirMed(); return; }
    var reste = M.t / 1000, i = 0, et = M.s.etapes;
    while (reste >= et[i][0]) { reste -= et[i][0]; i++; }
    var p = $('#pratique'), e = et[i];
    if (i !== M.i) {
      M.i = i;
      p.querySelector('.p-texte h2').textContent = typo(e[1]);
      p.querySelector('.p-texte p').textContent = typo(e[2]);
      cloche();
    }
    var taille = 0.72, mot = '';
    if (e[3]) {   // souffle guidé : le disque grandit à l'inspiration, décroît à l'expiration
      var a = e[3][0], b = e[3][1], x = reste % (a + b), haut = x < a;
      var q = haut ? x / a : 1 - (x - a) / b;
      mot = haut ? 'Inspire' : 'Expire';
      taille = 0.55 + 0.45 * (0.5 - 0.5 * Math.cos(Math.PI * q));
    }
    p.querySelector('.disque').style.transform = 'scale(' + (calme.matches ? 0.8 : taille).toFixed(3) + ')';
    var m = p.querySelector('.cercle span'); if (m.textContent !== mot) m.textContent = mot;
    p.querySelector('.avance-c').style.strokeDashoffset = (1 - M.t / M.total).toFixed(4);
    var r = mmss(Math.ceil((M.total - M.t) / 1000)), c = p.querySelector('.p-temps'); if (c.textContent !== r) c.textContent = r;
    requestAnimationFrame(battre);
  }
  function pauseMed(oui) {
    if (!M || M.pause === oui) return;
    M.pause = oui;
    var b = $('#pratique [data-a="med-pause"]'); if (b) b.textContent = oui ? 'Reprendre' : 'Pause';
    if (oui) dormir();
    else { preparerSon(); veiller(); M.avant = performance.now(); requestAnimationFrame(battre); }
  }
  function finirMed() {
    var s = M.s, c = CARTES[s.c];
    cloche(); cloche(1.6); cloche(3.2);
    dormir(); M = null;
    E.med.n[s.id] = faitesMed(s) + 1;
    E.lu[c.id] = 1;
    compterSerie(); sauver();
    $('#pratique').innerHTML = '<div class="fond" ' + bg(s.img) + '></div><div class="voile"></div><div class="p-fin"><p class="sur">Séance terminée · ' + s.min + ' min</p><h2>' + T(s.titre) + '</h2>' +
      '<blockquote class="q">' + T(c.t) + '</blockquote><p class="ref">' + T(nomDe(c) + ' · ' + c.r) + '</p>' +
      '<div class="actes">' + btGarder(c.id) + '</div><button class="plein" data-a="med-quitter">Terminer</button></div>';
    $('#pratique .plein').focus({ preventScroll: true });
  }
  function quitterMed() {
    dormir(); M = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) { /* facultatif */ }
    var p = $('#pratique'); p.hidden = true; p.innerHTML = '';
    onglet('med');
  }

  /* ------------------------------------------------------------ 8. actions */
  var onglets = { courant: '' };
  var NOMS = { auj: 'aujourdhui', fil: 'fil', med: 'mediter', bib: 'bibliotheque' };

  function onglet(v, sansRendu) {
    if (!NOMS[v]) v = 'auj';
    onglets.courant = v;
    Object.keys(NOMS).forEach(function (k) { $('#vue-' + k).classList.toggle('on', k === v); });
    Array.prototype.forEach.call(document.querySelectorAll('#onglets button'), function (b) {
      var on = b.getAttribute('data-v') === v;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (v === 'auj') rendreAuj();
    else if (v === 'bib') rendreBib();
    else if (v === 'med') rendreMed();
    else if (!sansRendu) {
      if (!P) rendreFil(); else flux.scrollTop = P.i * flux.clientHeight;
    }
    try { history.replaceState(null, '', '#' + NOMS[v]); } catch (e) { /* cadre restreint */ }
  }

  function copier(texte, msg) {
    try {
      navigator.clipboard.writeText(texte).then(function () { toast(msg || 'Copié'); }, function () { toast('Copie impossible ici'); });
    } catch (e) { toast('Copie impossible ici'); }
  }
  function basculerGarde(id) {
    var k = E.garde.indexOf(id), on = k < 0;
    if (on) { E.garde.push(id); E.pas.garde = true; } else E.garde.splice(k, 1);
    Array.prototype.forEach.call(document.querySelectorAll('[data-a="garder"][data-id="' + id + '"]'), function (b) {
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      var s = b.querySelector('span'); if (s) s.textContent = on ? 'Gardé' : 'Garder';
    });
    sauver();
    toast(on ? 'Gardé dans Mes passages' : 'Retiré de Mes passages');
  }
  // Couleurs d'accent proposées dans Réglages. c : teinte, clair : texte, haut et bas : dégradé des boutons, sur : texte posé dessus.
  var ACCENTS = [
    { id: 'terre', nom: 'Terre cuite', c: '#d0703f', clair: '#eaa274', haut: '#e0824e', bas: '#bd5d2e', sur: '#1a0e07' },
    { id: 'or', nom: 'Or antique', c: '#c59a3c', clair: '#e6c886', haut: '#d6ad52', bas: '#a67c26', sur: '#1a1305' },
    { id: 'egee', nom: 'Bleu égéen', c: '#5a94b8', clair: '#9ec6de', haut: '#6ba6c9', bas: '#3f7799', sur: '#06131b' },
    { id: 'olivier', nom: 'Olivier', c: '#8a9f58', clair: '#bccb8f', haut: '#9db26a', bas: '#6c8140', sur: '#0f1506' },
    { id: 'pourpre', nom: 'Pourpre', c: '#b65c82', clair: '#e0a2bb', haut: '#c86f94', bas: '#964566', sur: '#1b0710' },
    { id: 'ivoire', nom: 'Ivoire', c: '#cfc7b6', clair: '#f2ebdd', haut: '#e9e2d2', bas: '#b9b1a0', sur: '#15130f' }
  ];
  function accentCourant() { return ACCENTS.filter(function (x) { return x.id === E.accent; })[0] || ACCENTS[0]; }
  function appliquerAccent() {
    var a = accentCourant(), st = document.documentElement.style;
    var rvb = [1, 3, 5].map(function (k) { return parseInt(a.c.substr(k, 2), 16); }).join(',');
    st.setProperty('--accent', a.c); st.setProperty('--accent-clair', a.clair);
    st.setProperty('--accent-haut', a.haut); st.setProperty('--accent-bas', a.bas); st.setProperty('--sur-accent', a.sur);
    st.setProperty('--accent-voile', 'rgba(' + rvb + ',.09)'); st.setProperty('--accent-filet', 'rgba(' + rvb + ',.45)');
  }
  function appliquerTaille() { document.documentElement.style.setProperty('--echelle', [1, 1.1, 1.22][E.taille] || 1); }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]');
    if (!b) return;
    var a = b.getAttribute('data-a'), id = b.getAttribute('data-id') || '';
    switch (a) {
      case 'installer': feuilleInstallation(); break;
      case 'onglet': onglet(b.getAttribute('data-v')); break;
      case 'onglet-auj': onglet('auj'); break;
      case 'onglet-bib': onglet('bib'); break;
      case 'seance': ouvrirFil('seance', id); break;
      case 'oeuvre': ouvrirFil('oeuvre', id, b.getAttribute('data-c') || ''); break;
      case 'theme': E.pas.theme = true; ouvrirFil('theme', id); break;
      case 'parcours':
        var pc = D.parcours.filter(function (x) { return x.id === id; })[0];
        var s = pc.seances.filter(function (x) { return !E.faites[x.id]; })[0] || pc.seances[0];
        ouvrirFil('seance', s.id); break;
      case 'mode':
        var m = b.getAttribute('data-m');
        if (P && m === P.mode) { choisir(m); break; }
        if (m === 'theme' && !E.fil.der.theme) { feuilleThemes(); break; }
        ouvrirFil(m, m === 'seance' ? (E.fil.der.seance || seanceDuJour().id) : m === 'oeuvre' ? (E.fil.der.oeuvre || D.debuts[0]) : E.fil.der.theme);
        break;
      case 'choisir': choisir(P ? P.mode : 'seance'); break;
      case 'themes': feuilleThemes(); break;
      case 'seances': feuilleSeances(); break;
      case 'mes': feuilleMes(); break;
      case 'reglages': feuilleReglages(); break;
      case 'actualiser': actualiser(b); break;
      case 'fermer': fermerFeuille(); break;
      case 'garder': basculerGarde(id); break;
      case 'retirer': basculerGarde(id); feuilleMes(); majBib(); break;
      case 'copier-tout': copier(E.garde.map(texteDe).join('\n\n'), pl(E.garde.length, 'passage copié', 'passages copiés')); break;
      case 'taille':
        E.taille = Math.max(0, Math.min(2, E.taille + Number(b.getAttribute('data-d'))));
        appliquerTaille(); sauver();
        $('#nom-taille').textContent = ['Normale', 'Grande', 'Très grande'][E.taille];
        break;
      case 'accent':
        E.accent = id; appliquerAccent(); sauver();
        $('#nom-accent').textContent = accentCourant().nom;
        Array.prototype.forEach.call(document.querySelectorAll('.pastille'), function (x) {
          var on = x.getAttribute('data-id') === id; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on);
        });
        break;
      case 'partie':
        E.partie = id; sauver();
        if (app.classList.contains('feuille')) { $('#f-corps').innerHTML = choixPartie() + periodesDe(id); $('#f-corps').scrollTop = 0; } else majBib();
        break;
      case 'med-detail': feuilleMed(id); break;
      case 'med-theme': medTheme = id; var hautMed = $('#vue-med').scrollTop; rendreMed(); $('#vue-med').scrollTop = hautMed; break;
      case 'med-aide': feuilleAideMed(); break;
      case 'med-cloche': E.med.cloche = !E.med.cloche; sauver(); b.outerHTML = boutonCloche(); break;
      case 'med-lancer': lancerMed(id); break;
      case 'med-pause': if (M) pauseMed(!M.pause); break;
      case 'med-quitter': quitterMed(); break;
      case 'raz':
        $('#zone-raz').innerHTML = '<button class="petit danger" data-a="raz-ok">Confirmer : tout effacer</button><button class="petit" data-a="reglages">Annuler</button>';
        break;
      case 'raz-ok':
        var t = E.taille, ac = E.accent; E = neuf(); E.taille = t; E.accent = ac; P = null; sauver();
        fermerFeuille(); onglet('auj'); toast('Progression remise à zéro');
        break;
      case 'rail':
        var r = b.closest('.sec').querySelector('.rail');
        r.scrollBy({ left: Number(b.getAttribute('data-d')) * r.clientWidth * 0.8, behavior: 'smooth' });
        break;
    }
  });
  function choisir(m) { if (m === 'oeuvre') feuilleOeuvres(); else if (m === 'theme') feuilleThemes(); else feuilleSeances(); }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!$('#pratique').hidden) quitterMed(); else fermerFeuille(); }
    var r = e.target.classList && e.target.classList.contains('rail') ? e.target : null;
    if (r && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      r.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * 170, behavior: 'smooth' });
    }
  });
  window.addEventListener('hashchange', function () {
    var h = location.hash.slice(1), v = Object.keys(NOMS).filter(function (k) { return NOMS[k] === h; })[0];
    if (v && v !== onglets.courant) onglet(v);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { pauseMed(true); sauver(); }   // écran éteint ou autre appli : la séance attend
    else if (onglets.courant === 'auj') rendreAuj();   // au retour, la date a pu changer
  });

  /* ------------------------------------------------------------ 9. démarrage */
  // L'accueil contient les empreintes des scripts. Une vérification manuelle
  // interroge le serveur sans supprimer les données ni vider le cache local.
  async function actualiser(b) {
    b.disabled = true;
    b.textContent = 'Vérification…';
    try {
      var r = await fetch('./', { cache: 'no-store', redirect: 'error' });
      if (!r.ok) throw new Error();
      var html = await r.text();
      if (!html.includes('id="vue-auj"') || !html.includes('src="app.js?v=') || !html.includes('src="data.js?v=')) throw new Error();
      if (!b.isConnected || !app.classList.contains('feuille')) return;
      var memesScripts = Array.from(document.querySelectorAll('script[src^="app.js?"],script[src^="data.js?"]'))
        .every(function (s) { return html.includes('src="' + s.getAttribute('src') + '"'); });
      if (!memesScripts) { sauver(); location.reload(); return; }
      if ('serviceWorker' in navigator) {
        var reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
      b.textContent = 'Portique ' + D.version + ' est à jour';
    } catch (e) {
      b.textContent = 'Vérification impossible · Réessayer';
    } finally { b.disabled = false; }
  }

  function installerHorsLigne() {
    // Le service worker (sw.js) met toute l'appli en cache ; il n'existe que sur une adresse https ou localhost.
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    // Au passage de 1.0 à 1.1, le précédent cache peut être encore actif.
    // Confirmer la présence des deux scripts effectivement ouverts.
    var scripts = Array.from(document.querySelectorAll('script[src^="app.js?"],script[src^="data.js?"]'), s => s.src);
    function verifier() {
      var actif = navigator.serviceWorker.controller;
      if (!actif) return;
      var canal = new MessageChannel();
      var delai = setTimeout(function () { canal.port1.close(); }, 6000);
      canal.port1.onmessage = function (evt) {
        clearTimeout(delai);
        canal.port1.close();
        if (actif !== navigator.serviceWorker.controller) return;
        horsLigne = evt.data === true;
        var etat = $('#etat-local');
        if (etat) etat.innerHTML = etatHorsLigne();
      };
      actif.postMessage({ action: 'verifier', scripts: scripts }, [canal.port2]);
    }
    navigator.serviceWorker.addEventListener('controllerchange', verifier);
    verifier();
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(function () { return navigator.serviceWorker.ready; })
      .then(verifier)
      .catch(function () { /* La lecture en ligne reste disponible. */ });
  }

  function demarrer(chaud) {
    charger(chaud);
    appliquerTaille();
    appliquerAccent();
    var bs = document.querySelectorAll('#onglets button');
    bs[0].innerHTML = I.soleil + 'Aujourd’hui';
    bs[1].innerHTML = I.fil + 'Fil';
    bs[2].innerHTML = I.mediter + 'Méditer';
    bs[3].innerHTML = I.portique + 'Bibliothèque';
    $('.choix').insertAdjacentHTML('beforeend', I.bas);
    var url = new URL(location.href);
    var guide = url.searchParams.get('installer') === '1';
    if (guide) {
      url.searchParams.delete('installer');
      history.replaceState(null, '', url.href);
    }
    var h = location.hash.slice(1);
    onglet(Object.keys(NOMS).filter(function (k) { return NOMS[k] === h; })[0] || 'auj');
    installerHorsLigne();
    if (guide && !installee) feuilleInstallation();
  }

  demarrer();
})();
