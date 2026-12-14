// DAARA MMW — comptes, affiche guddi àjjuma, programmes des kurel, mensualité et Kaamil (Firebase).
(function () {
  'use strict';
  var DOM = '@daaramm.app';
  var MENS = window.DMMW_MENSUALITE || 2000;
  var KURELS = [{ id: 'k1', nom: 'Kurel 1', affiche: 'img/kurel/k1-affiche.jpg', carre: 'img/kurel/k1-carre.jpg' }, { id: 'k2', nom: 'Kurel 2', affiche: 'img/kurel/k2-affiche.jpg', carre: 'img/kurel/k2-carre.jpg' }, { id: 'k3', nom: 'Kurel 3', affiche: 'img/kurel/k3-affiche.jpg', carre: 'img/kurel/k3-carre.jpg' }];
  var GROUPES = KURELS.concat([{ id: 'soxna', nom: 'Soxna yi' }]);
  var MOIS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
  var MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var JOURS = ['Dibéer', 'Altine', 'Talaata', 'Àllarba', 'Alxames', 'Àjjuma', 'Gaawu'];
  var SOUR = window.DMMW_SOURATES || [], JUK = window.DMMW_JUKKI || [];

  var I = {
    cloche: '<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
    livre: '<svg viewBox="0 0 24 24"><path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4Z"/><path d="M20 5h-6v15a2 2 0 0 1 2-2h4Z"/></svg>',
    fl: '<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
    retour: '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
    etoile: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    image: '<svg viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="10" cy="8" r="2"/><path d="m20 16-5-5-9 9"/></svg>',
    ouvrir: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>'
  };

  // ---------- Firebase ----------
  var fb = window.firebase, auth = null, db = null, FV = null;
  try {
    var app = fb.initializeApp(window.DMMW_FIREBASE, 'daara-mmw');
    auth = app.auth(); db = app.firestore(); FV = fb.firestore.FieldValue;
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]emu\b/.test(location.search)) {
      auth.useEmulator('http://127.0.0.1:9099'); db.useEmulator('127.0.0.1', 8080);
    }
  } catch (e) { console.warn('Firebase indisponible', e); }

  // ---------- notifications (Firebase Cloud Messaging) ----------
  var NOTIF = {
    vapid: window.DMMW_VAPID || '',
    ios: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    standalone: window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    possible: function () { return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && !!fb.messaging; },
    etat: function () { return this.possible() ? Notification.permission : 'non'; }
  };
  var messaging = null;
  function msg() {
    if (!messaging && NOTIF.possible()) { try { messaging = fb.app('daara-mmw').messaging(); messaging.onMessage(function (p) { var n = p.notification || {}; toast((n.title ? n.title + ' — ' : '') + (n.body || '')); }); } catch (e) { messaging = null; } }
    return messaging;
  }
  function enregistrerJeton() {
    if (!S.user || !NOTIF.vapid || NOTIF.etat() !== 'granted' || !msg()) return Promise.resolve(null);
    return navigator.serviceWorker.register('firebase-messaging-sw.js', { scope: './' }).then(function (reg) {
      return messaging.getToken({ vapidKey: NOTIF.vapid, serviceWorkerRegistration: reg });
    }).then(function (t) {
      if (!t) return null;
      localStorage.setItem('dmmw.jeton', t);
      return db.collection('daara_jetons').doc(t).set({ uid: S.user.uid, t: Date.now(), julli: localStorage.getItem('dmmw.julli') !== '0' }).then(function () { return t; });
    });
  }
  function activerNotifs() {
    if (!NOTIF.possible()) { toast(NOTIF.ios && !NOTIF.standalone ? 'Njëkk def application bi ci sa écran (Partager → Sur l’écran d’accueil), te ubbi ko fa.' : 'Sa téléphone mënul jot notifications ci navigateur bii.'); return; }
    if (!NOTIF.vapid) { toast('Notifications yi waajaguñu.'); return; }
    Notification.requestPermission().then(function (r) {
      if (r !== 'granted') { toast('Mayoo notifications yi. Mën nga leen ubbi ci paramètres téléphone bi.'); rendre(); return; }
      return enregistrerJeton().then(function () { toast('Notifications yi ubbiku nañu ✓'); rendre(); });
    }).catch(function (e) { console.warn(e); toast('Notifications yi mënuñu ubbiku. Jéemaatal.'); });
  }
  function blocNotifs() {
    if (!NOTIF.vapid) return '';
    var e = NOTIF.etat(), t;
    if (e === 'granted') t = '<p class="muted" style="margin:6px 0 0">✓ Ubbi nañu. Dinga jot benn message bu affiche guddi àjjuma bu bees génnee, walla bu responsable yi bindee benn xibaar.</p>';
    else if (e === 'denied') t = '<p class="muted" style="margin:6px 0 0">Tëj nga leen. Ngir ubbi leen : paramètres téléphone bi → Notifications → DAARA MMW.</p>';
    else if (e === 'non' && NOTIF.ios && !NOTIF.standalone) t = '<p class="muted" style="margin:6px 0 0">Ci iPhone ak iPad : njëkk def application bi ci sa écran (Safari → Partager → « Sur l’écran d’accueil »), ubbi ko ci icône bi, te dellu fii.</p>';
    else if (e === 'non') t = '<p class="muted" style="margin:6px 0 0">Navigateur bii mënul jot notifications. Jéemal ak Chrome walla Safari.</p>';
    else t = '<p class="muted" style="margin:6px 0 10px">Jot benn message ci sa téléphone bu affiche guddi àjjuma bu bees génnee.</p><button class="btn plein petit" data-act="notifs">🔔 Ubbi notifications yi</button>';
    return '<section class="card"><b>🔔 Notifications</b>' + t + '</section>';
  }

  var S = {
    pret: false, user: null, membre: null, membreCharge: false, admin: false, superAdmin: false,
    contenu: {}, paiements: {}, membres: [], admins: {},
    groupe: 'k1', annee: new Date().getFullYear(), filtre: 'tout'
  };
  var ecoutes = [];

  // ---------- outils ----------
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tel(t) { t = String(t || '').replace(/\D/g, ''); if (t.indexOf('00221') === 0) t = t.slice(5); else if (t.indexOf('221') === 0 && t.length === 12) t = t.slice(3); return t; }
  function identifiant(v) {
    v = String(v || '').trim();
    if (v.indexOf('@') > 0) return { email: v.toLowerCase(), contact: v.toLowerCase() };
    var t = tel(v); if (t.length < 7 || t.length > 15) return null;
    return { email: t + DOM, contact: t };
  }
  function F(n) { return Number(n || 0).toLocaleString('fr-FR').replace(/\s/g, ' ') + ' F'; }
  function ms(ts) { return ts ? (ts.toMillis ? ts.toMillis() : +ts) : 0; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function dateWo(iso) {
    if (!iso) return ''; var p = iso.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS_LONG[d.getMonth()] + ' ' + d.getFullYear();
  }
  function depuis(t) {
    if (!t) return ''; var d = new Date(t);
    return JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS_LONG[d.getMonth()] + ' · ' + ('0' + d.getHours()).slice(-2) + 'h' + ('0' + d.getMinutes()).slice(-2);
  }
  function erreur(e) {
    var c = (e && e.code) || '';
    if (c.indexOf('email-already-in-use') >= 0) return 'Am na ba pare compte bu am bii email/numéro. Dugg rek.';
    if (c.indexOf('invalid-credential') >= 0 || c.indexOf('wrong-password') >= 0 || c.indexOf('user-not-found') >= 0 || c.indexOf('invalid-login') >= 0) return 'Email/numéro walla mot de passe bi baaxul.';
    if (c.indexOf('weak-password') >= 0) return 'Mot de passe bi dafa war a am lu mat 6 araf.';
    if (c.indexOf('invalid-email') >= 0) return 'Email bi baaxul.';
    if (c.indexOf('network') >= 0 || c.indexOf('unavailable') >= 0) return 'Amul connexion internet. Jéemaatal.';
    if (c.indexOf('too-many-requests') >= 0) return 'Jéem nga bu bari. Xaaral ay simili.';
    if (c.indexOf('permission-denied') >= 0) return 'Amoo sañ-sañ def lii.';
    return 'Am na lu baaxul. Jéemaatal.';
  }
  function toast(m) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }
  function C(id) { return S.contenu[id] || {}; }
  function sauver(id, data) { return db.collection('daara_contenu').doc(id).set(data, { merge: true }).catch(function (e) { toast(erreur(e)); throw e; }); }

  // ---------- session ----------
  function arreter() { ecoutes.forEach(function (f) { try { f(); } catch (e) {} }); ecoutes = []; }
  function ecouter() {
    arreter();
    var u = S.user;
    ecoutes.push(db.collection('daara_membres').doc(u.uid).onSnapshot(function (d) {
      S.membre = d.exists ? d.data() : null; S.membreCharge = true; rendre();
    }, function () { S.membreCharge = true; rendre(); }));
    ecoutes.push(db.collection('daara_admins').onSnapshot(function (q) {
      S.admins = {}; q.forEach(function (d) { S.admins[d.id] = true; });
      S.admin = S.superAdmin || !!S.admins[u.uid]; rendre();
    }, function () {}));
    ecoutes.push(db.collection('daara_contenu').onSnapshot(function (q) {
      S.contenu = {}; q.forEach(function (d) { S.contenu[d.id] = d.data(); });
      try { localStorage.removeItem('dmmw.introAudio'); } catch (e) {}
      rendre();
    }, function (e) { console.warn(e); }));
    ecoutes.push(db.collection('daara_paiements').onSnapshot(function (q) {
      S.paiements = {}; q.forEach(function (d) { S.paiements[d.id] = d.data(); }); rendre();
    }, function (e) { console.warn(e); }));
    ecoutes.push(db.collection('daara_presences').onSnapshot(function (q) {
      S.presences = {}; q.forEach(function (d) { S.presences[d.id] = d.data(); }); rendre();
    }, function () {}));
    ecoutes.push(db.collection('daara_membres').onSnapshot(function (q) {
      S.membres = []; q.forEach(function (d) { var m = d.data(); m.uid = d.id; S.membres.push(m); });
      S.membres.sort(function (a, b) { return String(a.nom).localeCompare(String(b.nom)); }); rendre();
    }, function () {}));
  }
  if (auth) auth.onAuthStateChanged(function (u) {
    S.user = u; S.membre = null; S.membreCharge = false; S.contenu = {}; S.paiements = {}; S.presences = {};
    S.superAdmin = !!(u && (window.DMMW_ADMIN_UIDS || []).indexOf(u.uid) >= 0); S.admin = S.superAdmin;
    if (u) { ecouter(); setTimeout(function () { enregistrerJeton().catch(function () {}); }, 2500); } else { arreter(); modeAuth = 'dugg'; }
    S.pret = true; rendre();
  }); else { S.pret = true; }

  // ---------- rendu ----------
  var view = document.getElementById('view'), nav = document.getElementById('nav'), who = document.getElementById('who');
  function mesurer() { var t = document.querySelector('.top'); document.documentElement.style.setProperty('--hd', (t ? t.offsetHeight : 66) + 'px'); document.documentElement.style.setProperty('--nv', (nav && !nav.hidden ? nav.offsetHeight : 0) + 'px'); }
  window.addEventListener('resize', mesurer); setTimeout(mesurer, 0); setTimeout(mesurer, 1500);
  var rendreEnAttente = false, derniereRoute = null, finAnim = null;
  setInterval(function () { if ((route() === '/' || route() === '/julli') && modal.hidden && S.membre) rendreMaintenant(); }, 30000); // compte à rebours
  function rendre() {
    if (rendreEnAttente) return; rendreEnAttente = true;
    requestAnimationFrame(function () { rendreEnAttente = false; rendreMaintenant(); });
  }
  function route() { return (location.hash.replace(/^#/, '') || '/').split('?')[0]; }
  function rendreMaintenant() {
    if (!auth) { view.innerHTML = '<div class="card">Firebase yebul. Seetal sa connexion internet te yeesal page bi.</div>'; return; }
    if (!S.pret) { view.innerHTML = '<p class="load">Mu ngi yeb…</p>'; return; }
    if (!S.user) {
      nav.hidden = true; who.textContent = '';
      if (view.getAttribute('data-page') === 'auth-' + modeAuth) return; // ne pas effacer ce qui est en train d'être tapé
      view.innerHTML = pageAuth(); view.setAttribute('data-page', 'auth-' + modeAuth); lierAuth(); return;
    }
    view.removeAttribute('data-page');
    if (!S.membreCharge) { view.innerHTML = '<p class="load">Mu ngi yeb…</p>'; return; }
    if (!S.membre) {
      nav.hidden = true;
      if (!document.getElementById('fProf')) { view.innerHTML = pageProfil(); lierProfil(); }
      return;
    }
    nav.hidden = false;
    who.textContent = S.membre.nom + (S.admin ? ' · responsable' : '');
    var r = route(), html;
    var m = r.match(/^\/programme\/(k[123])$/);
    if (m) html = pageProgramme(m[1]);
    else if (r === '/kurel') html = pageKurels();
    else if (r === '/mensualite') html = pageMens();
    else if (/^\/mensualite\/(k[123]|soxna)$/.test(r)) html = pageMens(r.slice(12));
    else if (r === '/kaamil') html = pageKaamil();
    else if (r === '/suuraat') html = pageSuuraat();
    else if (r === '/jukkiyi') html = pageJukkiYi();
    else if (/^\/jukki\/\d+$/.test(r) && +r.slice(7) >= 1 && +r.slice(7) <= 30) html = pageJukki(+r.slice(7));
    else if (r === '/compte') html = pageCompte();
    else if (r === '/banniere') html = pageBanniere();
    else if (r === '/julli') html = pageJulli();
    else html = pageAccueil();
    if (r !== derniereRoute) { // animation seulement quand on ouvre une page, pas à chaque mise à jour
      derniereRoute = r; view.classList.add('anim'); clearTimeout(finAnim);
      finAnim = setTimeout(function () { view.classList.remove('anim'); }, 1600);
    }
    view.innerHTML = html;
    var q = (location.hash.split('?')[1] || '').match(/s=(\d+)/);
    if (q && aDefiler !== location.hash) { var el = document.getElementById('s-' + q[1]); if (el) { aDefiler = location.hash; el.scrollIntoView(); window.scrollBy(0, -120); } }
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      var t = a.getAttribute('data-tab'); a.classList.toggle('on', t === '/kurel' ? (r === t || r.indexOf('/programme') === 0) : t === '/julli' ? (r === t || r.indexOf('/mensualite') === 0) : t === '/kaamil' ? (r === t || r.indexOf('/jukki') === 0 || r === '/suuraat' || r === '/jukkiyi') : r === t);
    });
  }
  window.addEventListener('hashchange', function () { aDefiler = null; window.scrollTo(0, 0); rendre(); });

  // ---------- connexion / inscription ----------
  var modeAuth = 'dugg';
  function optionsKurel(sel) {
    return GROUPES.map(function (g) { return '<option value="' + g.id + '"' + (sel === g.id ? ' selected' : '') + '>' + g.nom + '</option>'; }).join('');
  }
  function pageAuth() {
    var bindu = modeAuth === 'bindu';
    return '<div class="auth"><img class="logo-grand" src="img/logo.png" alt="Logo DAARA MMW">' +
      '<h1>DAARA MMW</h1><p class="sous">Dalal jàmm ci application kurel bi</p>' +
      '<div class="card"><div class="seg"><button data-mode="dugg" class="' + (bindu ? '' : 'on') + '">Dugg</button><button data-mode="bindu" class="' + (bindu ? 'on' : '') + '">Bindu (créer compte)</button></div>' +
      '<form id="fAuth" autocomplete="on">' +
      (bindu ? '<label for="aNom">Sa tur ak sa sant</label><input id="aNom" required maxlength="60" autocomplete="name" placeholder="Ex : Moustapha Diop">' +
        '<label for="aKurel">Sa kurel</label><select id="aKurel">' + optionsKurel('k1') + '</select>' : '') +
      '<label for="aId">Email walla numéro téléphone</label><input id="aId" required autocomplete="username" inputmode="email" placeholder="77 123 45 67 walla nit@email.com">' +
      '<label for="aMdp">Mot de passe</label><input id="aMdp" type="password" required minlength="6" autocomplete="' + (bindu ? 'new-password' : 'current-password') + '" placeholder="Lu mat 6 araf">' +
      '<p class="err" id="aErr"></p>' +
      '<button class="btn plein" type="submit">' + (bindu ? 'Créer sama compte' : 'Dugg') + '</button></form></div>' +
      (bindu ? '' : '<p class="muted" style="text-align:center">Amoo compte ? <button class="lien" data-mode="bindu">Bindu fii</button></p>') + '</div>';
  }
  function lierAuth() {
    Array.prototype.forEach.call(view.querySelectorAll('[data-mode]'), function (b) {
      b.onclick = function (e) { e.preventDefault(); modeAuth = b.getAttribute('data-mode'); rendreMaintenant(); };
    });
    var f = document.getElementById('fAuth'), err = document.getElementById('aErr');
    f.onsubmit = function (e) {
      e.preventDefault(); err.textContent = '';
      var id = identifiant(document.getElementById('aId').value), mdp = document.getElementById('aMdp').value;
      if (!id) { err.textContent = 'Bindal email bu baax walla numéro téléphone.'; return; }
      if (mdp.length < 6) { err.textContent = 'Mot de passe bi dafa war a am lu mat 6 araf.'; return; }
      var btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      var p;
      if (modeAuth === 'bindu') {
        var nom = document.getElementById('aNom').value.trim(), kurel = document.getElementById('aKurel').value;
        if (nom.length < 2) { err.textContent = 'Bindal sa tur.'; btn.disabled = false; return; }
        p = auth.createUserWithEmailAndPassword(id.email, mdp).then(function (c) {
          return db.collection('daara_membres').doc(c.user.uid).set({ nom: nom.slice(0, 60), kurel: kurel, contact: id.contact.slice(0, 80), createdAt: FV.serverTimestamp() });
        });
      } else p = auth.signInWithEmailAndPassword(id.email, mdp);
      p.catch(function (e2) { err.textContent = erreur(e2); btn.disabled = false; });
    };
  }
  function pageProfil() {
    return '<div class="auth"><div class="card"><h1>Mottali sa compte</h1><form id="fProf">' +
      '<label for="pNom">Sa tur ak sa sant</label><input id="pNom" required maxlength="60">' +
      '<label for="pKurel">Sa kurel</label><select id="pKurel">' + optionsKurel('k1') + '</select>' +
      '<p class="err" id="pErr"></p><button class="btn plein">Denc</button></form>' +
      '<p class="muted" style="text-align:center"><button class="lien" id="pOut">Génn</button></p></div></div>';
  }
  function lierProfil() {
    document.getElementById('pOut').onclick = function () { auth.signOut(); };
    document.getElementById('fProf').onsubmit = function (e) {
      e.preventDefault();
      var nom = document.getElementById('pNom').value.trim(); if (nom.length < 2) return;
      var em = S.user.email || '', contact = em.slice(-DOM.length) === DOM ? em.slice(0, -DOM.length) : em;
      db.collection('daara_membres').doc(S.user.uid).set({ nom: nom.slice(0, 60), kurel: document.getElementById('pKurel').value, contact: contact.slice(0, 80), createdAt: FV.serverTimestamp() })
        .catch(function (e2) { document.getElementById('pErr').textContent = erreur(e2); });
    };
  }

  // ---------- accueil ----------
  function rebours(a) {
    if (!a.date) return '';
    var p = a.date.split('-'), h = (a.heure || '21:00').split(':');
    var cible = new Date(+p[0], +p[1] - 1, +p[2], +h[0], +h[1]).getTime(), d = cible - Date.now();
    if (d < -6 * 3600000) return '<div class="rebours fini">Guddi àjjuma bii weesu na</div>';
    if (d <= 0) return '<div class="rebours fini">🟢 Mu ngi xew léegi !</div>';
    var j = Math.floor(d / 86400000), hh = Math.floor(d % 86400000 / 3600000), mm = Math.floor(d % 3600000 / 60000);
    return '<div class="rebours"><span><b>' + j + '</b><small>fan</small></span><span><b>' + hh + '</b><small>waxtu</small></span><span><b>' + mm + '</b><small>simili</small></span></div>';
  }
  function anneau(pc, taille, couleur) {
    var C = 213.63, off = (C * (1 - pc / 100)).toFixed(1);
    return '<svg class="anneau" style="width:' + taille + 'px;height:' + taille + 'px" viewBox="0 0 80 80" aria-label="' + pc + ' %"><circle class="fond" cx="40" cy="40" r="34"/>' +
      (pc > 0 ? '<circle class="val" cx="40" cy="40" r="34" stroke="' + (couleur || 'var(--vert2)') + '" style="stroke-dasharray:' + C + ';stroke-dashoffset:' + off + ';--plein:' + C + '"/>' : '') + '<text x="40" y="41">' + pc + '%</text></svg>';
  }
  function pcKurel(k) { var p = prog(k), c = compter(p.xasidas); return p.xasidas.length ? Math.round(c.ok * 100 / p.xasidas.length) : 0; }
  function ilYa(t) {
    var d = Math.max(0, Date.now() - t), mn = Math.floor(d / 60000);
    if (mn < 1) return 'léegi'; if (mn < 60) return 'am na ' + mn + ' simili';
    var h = Math.floor(mn / 60); if (h < 24) return 'am na ' + h + ' waxtu';
    var j = Math.floor(h / 24); if (j < 7) return 'am na ' + j + ' fan';
    var x = new Date(t); return x.getDate() + ' ' + MOIS_LONG[x.getMonth()] + ' ' + x.getFullYear();
  }
  // Texte façon WhatsApp : *gras*, _italique_, ~barré~.
  function wa(t) { return esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_\n]+)_/g, '$1<i>$2</i>').replace(/~([^~\n]+)~/g, '<s>$1</s>'); }
  // « Dinaa ñëw » : chacun dit s'il vient à la guddi àjjuma affichée (clé = date + heure de l'affiche).
  function cleAff(a) { return a.date ? String(a.date) + '|' + String(a.heure || '') : ''; }
  function blocNew(a) {
    var cle = cleAff(a); if (!cle) return '';
    var fin = new Date(a.date + 'T23:59:59'); if (fin < new Date()) return '';
    var ni = S.membres.filter(function (m) { return (S.presences[m.uid] || {}).cle === cle; }), moi = (S.presences[S.user.uid] || {}).cle === cle;
    return '<section class="nyew a"><button class="btn ' + (moi ? 'ligne' : 'plein') + '" data-act="nyew">' + (moi ? '✓ Dinga ñëw · bës ngir soppi' : '✅ Dinaa ñëw') + '</button>' +
      '<p><b>' + ni.length + '</b> ' + (ni.length > 1 ? 'nit ñoo wax ne dinañu ñëw' : 'nit moo wax ne dina ñëw') + '</p>' +
      (S.admin && ni.length ? '<details><summary>Seet tur yi</summary><p class="muted">' + ni.map(function (m) { return esc(m.nom) + ' (' + esc(nomGroupe(m.kurel)) + ')'; }).join(', ') + '</p></details>' : '') + '</section>';
  }
  function ndajeYi() { var auj = new Date().toISOString().slice(0, 10); return (C('ndaje').items || []).filter(function (x) { return !x.date || x.date >= auj; }).sort(function (p, q) { return String(p.date).localeCompare(String(q.date)); }); }
  function blocNdaje() {
    var l = ndajeYi(); if (!l.length && !S.admin) return '';
    var h = '<div class="titre-sec"><h2>Ndaje yi ci kanam</h2>' + (S.admin ? '<button class="btn petit" data-act="ndadd">+ Yokk ndaje</button>' : '') + '</div>';
    if (!l.length) return h + '<p class="muted">Amul ndaje bu ñu bind.</p>';
    return h + l.map(function (x) {
      var d = x.date ? new Date(x.date + 'T12:00:00') : null;
      return '<div class="card ndaje a">' + (d ? '<span class="nd-d"><b>' + d.getDate() + '</b><small>' + MOIS[d.getMonth()] + '</small></span>' : '<span class="nd-d"><b>•</b></span>') +
        '<div class="corps"><b>' + esc(x.titre) + '</b><small>' + [x.date ? dateWo(x.date) : '', x.heure ? x.heure.replace(':', 'h') : '', x.lieu].filter(Boolean).map(esc).join(' · ') + '</small>' +
        (x.texte ? '<p>' + wa(x.texte) + '</p>' : '') + '</div>' +
        (S.admin ? '<div class="nd-adm"><button data-act="ndedit" data-id="' + esc(x.id) + '" aria-label="Soppi">✎</button><button data-act="nddel" data-id="' + esc(x.id) + '" aria-label="Far">×</button></div>' : '') + '</div>';
    }).join('');
  }
  function pageBanniere() {
    var b = C('banniere'), im = b.image || b.large;
    var h = '<a class="retour" href="#/">' + I.retour + ' Accueil</a>';
    if (!im && !b.texte) h += '<p class="muted">Amul bannière léegi.</p>';
    if (im) h += '<img class="ban-plein a" src="' + esc(im) + '" alt="' + esc(b.titre || '') + '">';
    if (b.titre || b.texte) h += '<section class="infos libre a">' + (b.titre ? '<h2>' + esc(b.titre) + '</h2>' : '') + (b.texte ? '<p>' + wa(b.texte) + '</p>' : '') + '</section>';
    if (S.admin) h += '<div class="row" style="justify-content:center"><button class="btn or petit" data-act="banniere">' + (im ? 'Soppi bannière bi' : 'Def benn bannière') + '</button>' + (im ? '<button class="btn ligne petit" data-act="banfar">Far bannière bi</button>' : '') + '</div>';
    return h;
  }
  function pageAccueil() {
    var a = C('affiche'), ne = NOTIF.etat(), bn = C('banniere'), bImg = bn.large || bn.image;
    var h = bImg ? '<a class="banniere a" href="#/banniere" aria-label="' + esc(bn.titre || 'Bannière') + '"><img src="' + esc(bImg) + '" alt="' + esc(bn.titre || '') + '"></a>' : '';
    h += '<div class="affiche plein a' + (bImg ? ' apres-ban' : '') + '" id="affiche">' + (a.image ? '<div class="flou" style="background-image:url(' + esc(a.image) + ')"></div>' : '') +
      (a.image ? '<img src="' + esc(a.image) + '" alt="Affiche ' + esc(a.titre || 'guddi àjjuma') + '">' :
        '<div class="vide"><img src="img/logo.png" alt=""><b>GUDDI ÀJJUMA</b><span>Affiche bu bees dina feeñ fii.</span></div>') +
      '<span class="badge">GUDDI ÀJJUMA</span>' + rebours(a) + '<span class="defile">⌄</span></div>';
    h += (NOTIF.vapid && !localStorage.getItem('dmmw.notifbye') && (ne === 'default' || (ne === 'non' && NOTIF.ios && !NOTIF.standalone)) ?
      '<div class="notif-ban a"><span>🔔</span><div><b>Bëgg nga xam bu guddi àjjuma amee ?</b><small>' + (ne === 'default' ? 'Ubbi notifications yi, dinga jot benn message ci sa téléphone.' : 'Njëkk def application bi ci sa écran (Partager → « Sur l’écran d’accueil »), te ubbi ko fa.') + '</small>' +
      (ne === 'default' ? '<button class="btn plein petit" data-act="notifs">Ubbi ko</button>' : '') + '</div><button class="suppr" data-act="notifbye" aria-label="Tëj">×</button></div>' : '');
    if (a.titre || a.date || a.heure || a.lieu || a.details) {
      h += '<section class="infos libre a"><h2>' + esc(a.titre || 'Guddi Àjjuma') + '</h2><dl>' +
        (a.date ? '<dt>Bés</dt><dd>' + esc(dateWo(a.date)) + '</dd>' : '') +
        (a.heure ? '<dt>Waxtu</dt><dd>' + esc(a.heure.replace(':', 'h')) + '</dd>' : '') +
        (a.lieu ? '<dt>Fan</dt><dd>' + esc(a.lieu) + '</dd>' : '') + '</dl>' +
        (a.details ? '<p>' + wa(a.details) + '</p>' : '') + '</section>';
    }
    h += blocNew(a);
    if (S.admin) h += '<div class="row" style="justify-content:center;margin-bottom:10px"><button class="btn or petit" data-act="affiche">Soppi affiche bi</button></div>';
    var pj = prochaineJulli();
    if (pj) h += '<a class="julli-une a" href="#/julli"><span class="ji">🕌</span><span><small>Julli bi ci topp · Touba</small><b>' + pj.wo + ' · ' + hm(pj.t) + '</b></span><span class="jr">' + dansMin(pj.t) + '</span></a>';
    h += blocNdaje();
    // Kaamil de la semaine
    var k = kaamil(), nlu = nbLus(k), pk = Math.round(nlu * 100 / 60);
    h += '<a class="card kaamil-une a" href="#/kaamil"><div class="row" style="justify-content:space-between"><b>' + I.livre + ' Kaamilu ayu bés bi</b><b>' + nlu + ' / 60 hizb</b></div>' +
      '<div class="barre"><i style="width:' + pk + '%"></i></div><small>' + (nlu === 60 ? 'Kaamil bi mat na. Alhamdoulillah !' : (60 - nlu) + ' hizb ñoo des') + ' · Kaamil yi mat : ' + k.yoon + '</small></a>';
    // Xibaar
    var xs = (C('xibaar').items || []).slice().sort(function (p, q) { return q.t - p.t; });
    h += '<div class="titre-sec"><h2>Xibaar yi</h2>' + (S.admin ? '<button class="btn petit" data-act="xibadd">+ Yokk xibaar</button>' : '') + '</div>';
    if (!xs.length) h += '<p class="muted">Amagul xibaar.</p>';
    var ico = { kaamil: I.etoile, rep: I.cloche, en: I.cloche, affiche: I.image, banniere: I.image, info: I.info };
    h += '<div>' + xs.map(function (x) {
      return '<div class="card xib a"><span class="pastille ' + esc(x.type) + '">' + (ico[x.type] || I.info) + '</span><div class="corps"><b>' + esc(x.titre) + '</b>' +
        (x.texte ? '<p>' + esc(x.texte) + '</p>' : '') + (x.image && /^img\//.test(x.image) ? '<a href="' + (x.type === 'banniere' ? '#/banniere' : '#/') + '"><img class="xib-img" src="' + esc(x.image) + '" alt="" loading="lazy"></a>' : '') + '<span class="quand">' + ilYa(x.t) + '</span></div>' +
        (S.admin ? '<button class="suppr" data-act="xibdel" data-id="' + esc(x.id) + '" aria-label="Far xibaar bi">×</button>' : '') + '</div>';
    }).join('') + '</div>';
    return h;
  }

  // ---------- page des kurel ----------
  function pageKurels() {
    var h = '<h1 class="a">Kurel yi</h1><div class="grille-k">';
    h += KURELS.map(function (x) {
      var p = prog(x.id), c = compter(p.xasidas), pc = pcKurel(x.id);
      var nb = S.membres.filter(function (m) { return m.kurel === x.id; }).length;
      var moi = S.membre.kurel === x.id;
      if (x.carre) return '<a class="kurel-carre aff ' + x.id + ' a" href="#/programme/' + x.id + '" style="background-image:url(' + x.carre + ')" aria-label="' + x.nom + '">' + (moi ? '<span class="sa">Sa kurel</span>' : '') +
        (c.en ? '<span class="live-pt" title="Ñu ngi répété léegi"></span>' : '') + '<span class="kc-pc">' + pc + '%</span>' +
        '<span class="pts"><span><i style="background:#4cd68a"></i>' + c.ok + '</span><span><i style="background:#ffb547"></i>' + c.en + '</span><span><i style="background:#ff7a70"></i>' + c.ko + '</span></span></a>';
      if (x.couv) return '<a class="kurel-carre photo ' + x.id + ' a" href="#/programme/' + x.id + '" style="background-image:url(' + x.couv + ')">' + (moi ? '<span class="sa">Sa kurel</span>' : '') +
        (c.en ? '<span class="live-pt" title="Ñu ngi répété léegi"></span>' : '') + '<span class="kc-pc">' + pc + '%</span><span class="kc-bas"><h2>' + x.nom + '</h2><small>' + p.xasidas.length + ' xasida · ' + nb + ' membre' + (nb > 1 ? 's' : '') + '</small>' +
        '<span class="pts"><span><i style="background:#4cd68a"></i>' + c.ok + '</span><span><i style="background:#ffb547"></i>' + c.en + '</span><span><i style="background:#ff7a70"></i>' + c.ko + '</span></span></span></a>';
      return '<a class="kurel-carre ' + x.id + ' a" href="#/programme/' + x.id + '">' + (moi ? '<span class="sa">Sa kurel</span>' : '') +
        (c.en ? '<span class="live-pt" title="Ñu ngi répété léegi"></span>' : '') + anneau(pc, 64) +
        '<h2>' + x.nom + '</h2><small>' + p.xasidas.length + ' xasida · ' + nb + ' membre' + (nb > 1 ? 's' : '') + '</small>' +
        '<span class="pts"><span><i style="background:#4cd68a"></i>' + c.ok + '</span><span><i style="background:#ffb547"></i>' + c.en + '</span><span><i style="background:#ff7a70"></i>' + c.ko + '</span></span></a>';
    }).join('');
    return h + '</div>';
  }

  function prog(k) { var p = C(k); return { titre: p.titre || 'Programme Màggal 2027', xasidas: p.xasidas || [] }; }
  function statut(x) { return x.statut === 'ok' || x.statut === 'en' ? x.statut : 'ko'; }
  function compter(xs) { var c = { ok: 0, en: 0, ko: 0 }; xs.forEach(function (x) { c[statut(x)]++; }); return c; }
  function legende() {
    return '<div class="legende"><span><i style="background:var(--ok)"></i>Répété nañ ko</span><span><i style="background:var(--encours)"></i>Ñu ngi koy répété</span><span><i style="background:var(--ko)"></i>Répétéwuñu ko</span></div>';
  }
  function pageProgramme(k) {
    var p = prog(k), c = compter(p.xasidas), KK = KURELS[+k[1] - 1], nomK = KK.nom;
    var h = KK.affiche ? '<div class="affiche plein prog"><div class="flou" style="background-image:url(' + KK.affiche + ')"></div><img src="' + KK.affiche + '" alt="' + nomK + ' · ' + esc(p.titre) + '"><a class="retour sur" href="#/kurel" aria-label="Dellu ci Kurel yi">' + I.retour + '</a><span class="defile">⌄</span></div>' : '<a class="retour" href="#/kurel">' + I.retour + ' Kurel yi</a>' + (KK.couv ?
      '<div class="couv-k a" style="background-image:url(' + KK.couv + ')"><img class="ck-logo" src="img/logo.png" alt=""><div class="ck-bas"><b>' + nomK.toUpperCase() + '</b><span class="ck-or">' + esc(p.titre) + '</span><small>Daara Miftahoul Mounah Wassoul · ' + p.xasidas.length + ' xasida</small></div></div>' :
      '<h1>' + esc(p.titre) + '</h1><p class="muted" style="margin-top:-8px">' + nomK + ' · ' + p.xasidas.length + ' xasida</p>');
    if (S.admin) h += '<div class="row" style="margin-bottom:12px"><button class="btn petit" data-act="xadd" data-k="' + k + '">+ Yokk xasida</button><button class="btn ligne petit" data-act="ptitre" data-k="' + k + '">Soppi tur programme bi</button></div>';
    // (les compteurs sont affichés sous la liste, en pastilles de couleur sans texte)
    h += '<section class="card a"><h2 class="prog-t">' + esc(p.titre) + '</h2>';
    if (!p.xasidas.length) h += '<p class="muted">Programme bi bindagul.</p>';
    p.xasidas.forEach(function (x, i) {
      var s = statut(x), lib = { ok: 'Répété nañ ko', en: 'Ñu ngi koy répété', ko: 'Répétéwuñu ko' }[s];
      h += '<div class="xas"><span class="num">' + (i + 1) + '</span><div class="txt"><div class="titre">' + esc(x.titre) + '</div>' +
        (x.source ? '<div class="source">Jàng : ' + esc(x.source) + '</div>' : '') +
        (lienSur(x.audio) ? (audioDirect(x.audio) ? '<audio class="xa" controls preload="none" src="' + esc(x.audio) + '"></audio>' : '<a class="degg" href="' + esc(x.audio) + '" target="_blank" rel="noopener">▶ Dégg xasida bi</a>') : '') +
        (S.admin ? '<div class="adm"><button data-act="xedit" data-k="' + k + '" data-i="' + i + '">✎ Soppi</button><button data-act="xup" data-k="' + k + '" data-i="' + i + '">↑</button><button data-act="xdown" data-k="' + k + '" data-i="' + i + '">↓</button><button data-act="xdel" data-k="' + k + '" data-i="' + i + '">Far</button></div>' : '') +
        '</div>' + (S.admin ? '<button class="cloche ' + s + '" data-act="xcycle" data-k="' + k + '" data-i="' + i + '" title="' + lib + ' (bës ngir soppi)" aria-label="' + lib + '">' : '<span class="cloche ' + s + '" title="' + lib + '" aria-label="' + lib + '">') +
        I.cloche + (S.admin ? '</button>' : '</span>') + '</div>';
    });
    h += '</section><div class="pts-bas a" aria-label="Répété nañ ko : ' + c.ok + ', ñu ngi koy répété : ' + c.en + ', répétéwuñu ko : ' + c.ko + '"><span><i class="ok"></i>' + c.ok + '</span><span><i class="en"></i>' + c.en + '</span><span><i class="ko"></i>' + c.ko + '</span></div>';
    return h;
  }

  // ---------- mensualité ----------
  function docPaie(g, an) { return g + '_' + an; }
  function lignes(g, an) { return ((S.paiements[docPaie(g, an)] || {}).lignes || []).slice(); }
  // La mensualité est fermée tant qu'un responsable ne l'a pas ouverte (réglage gardé dans le document « affiche »).
  function mensOuverte() { return C('affiche').mensOuvert === true; }
  var ICO_MENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h12v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.3"/></svg>';
  function cartesMens() {
    var an = new Date().getFullYear();
    return '<div class="mens-cartes a">' + GROUPES.map(function (x) {
      var l = lignes(x.id, an), mt = (S.paiements[docPaie(x.id, an)] || {}).montant || MENS, tot = 0;
      l.forEach(function (r) { tot += (String(r.mois || '').match(/1/g) || []).length * mt; });
      return '<a class="mens-carte g-' + x.id + '" href="#/mensualite/' + x.id + '"><span class="mc-ico">' + ICO_MENS + '</span>' +
        '<small>Mensualité</small><b>' + esc(x.nom) + '</b><span class="mc-info">' + l.length + ' nit · ' + F(tot) + '</span></a>';
    }).join('') + '</div>';
  }
  function noteFerme() { return '<p class="mens-note a">🔒 Mensualité bi tëj na ci membre yi. Yow ak responsable yi rekk ñoo koy gis : mën ngeen dugal tur yi ba noppi laata ngeen koy ubbi.</p>'; }
  function pageMens(g) {
    var h;
    if (g) {
      S.groupe = g;
      h = '<a class="retour" href="#/mensualite">' + I.retour + ' Mensualité</a><h1 class="a">Mensualité · ' + esc(nomGroupe(g)) + '</h1>';
      if (!mensOuverte() && !S.admin) return h + '<p class="muted">Mensualité bi tëj na.</p>';
      return h + (mensOuverte() ? '' : noteFerme()) + panneauMens(true);
    }
    h = ongletsJulli('/mensualite') + '<h1 class="a">Mensualité</h1>';
    if (!mensOuverte() && S.admin) return h + noteFerme() + cartesMens() + '<div class="row a" style="margin-top:12px"><button class="btn" data-act="mensbascule">Ubbi mensualité bi</button></div>';
    if (mensOuverte()) return h + samaMens() + cartesMens() + (S.admin ? '<div class="row a" style="margin-top:12px"><button class="btn ligne petit" data-act="mensbascule">🔒 Tëj mensualité bi</button></div>' : '');
    return h + '<section class="card ferme a"><div class="cadenas"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>' +
      '<h2>Mensualité bi tëj na</h2><p class="muted">Dina ubbiku bu ndigal bi ñëwee. Jërëjëf ci sa muñ.</p>' +
      (S.admin ? '<button class="btn" data-act="mensbascule">Ubbi mensualité bi</button>' : '') + '</section>';
  }
  function samaMens() {
    var g = S.membre.kurel, an = new Date().getFullYear(), mt = (S.paiements[docPaie(g, an)] || {}).montant || MENS, nm = String(S.membre.nom).trim().toLowerCase();
    var r = lignes(g, an).filter(function (x) { return x.uid === S.user.uid; })[0] || lignes(g, an).filter(function (x) { return String(x.nom).trim().toLowerCase() === nm; })[0];
    var h = '<section class="card sama-mens a"><h2>Sama mensualité · ' + an + '</h2>';
    if (!r) return h + '<p class="muted">Sa tur nekkagul ci tableau ' + esc(nomGroupe(g)) + '. Wax ko benn responsable.</p></section>';
    var mo = String(r.mois || '').padEnd(12, '0'), n = (mo.match(/1/g) || []).length, ba = new Date().getMonth() + 1, des = 0;
    for (var j = 0; j < ba; j++) if (mo[j] !== '1') des++;
    h += '<div class="sm-mois">' + MOIS.map(function (m, j) { return '<span class="' + (mo[j] === '1' ? 'oui' : j < ba ? 'non' : '') + '">' + m + '</span>'; }).join('') + '</div>' +
      '<p><b>' + F(n * mt) + '</b> la joxe ci ' + an + ' (' + n + ' weer).' + (des ? ' <span class="sm-des">' + des + ' weer ' + (des > 1 ? 'ñoo des' : 'moo des') + ' : ' + F(des * mt) + '</span>' : ' <span class="sm-ok">Amoo bor. Jërëjëf !</span>') + '</p></section>';
    return h;
  }
  function panneauMens(seul) {
    var g = S.groupe, an = S.annee, l = lignes(g, an), mt = (S.paiements[docPaie(g, an)] || {}).montant || MENS;
    var h = '<section class="card a"><h2 style="margin-top:0">' + F(mt) + ' ci weer wu nekk</h2>' + (seul ? '' :
      '<div class="groupes">' + GROUPES.map(function (x) { return '<button data-groupe="' + x.id + '" class="' + (g === x.id ? 'on' : '') + '">' + x.nom + '</button>'; }).join('') + '</div>') +
      '<div class="row" style="justify-content:space-between;margin-bottom:8px"><button class="btn ligne petit" data-annee="-1">‹ ' + (an - 1) + '</button><b>' + an + '</b><button class="btn ligne petit" data-annee="1">' + (an + 1) + ' ›</button></div>';
    var total = 0;
    if (!l.length) h += '<p class="muted">Kenn bindagul ci ' + GROUPES.filter(function (x) { return x.id === g; })[0].nom + ' ci ' + an + '.</p>';
    else {
      h += '<div class="table-wrap"><table class="mens"><thead><tr><th>Tur</th>' + MOIS.map(function (m) { return '<th>' + m + '</th>'; }).join('') + '<th>Joxe</th></tr></thead><tbody>';
      l.forEach(function (r, i) {
        var mo = String(r.mois || '').padEnd(12, '0'), n = 0;
        h += '<tr><td>' + (S.admin ? '<button class="lien" data-act="mnom" data-i="' + i + '">' + esc(r.nom) + '</button>' : esc(r.nom)) + '</td>';
        for (var j = 0; j < 12; j++) {
          var oui = mo[j] === '1'; if (oui) n++;
          h += '<td>' + (S.admin ? '<button class="case ' + (oui ? 'oui' : 'non') + '" data-act="mcase" data-i="' + i + '" data-j="' + j + '" aria-label="' + esc(r.nom) + ' ' + MOIS_LONG[j] + (oui ? ' : joxe na' : ' : joxeegul') + '">' + (oui ? '✓' : '·') + '</button>' :
            '<span class="case ' + (oui ? 'oui' : 'non') + '">' + (oui ? '✓' : '·') + '</span>') + '</td>';
        }
        total += n * mt;
        h += '<td><b>' + F(n * mt) + '</b></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '<div class="total"><span>Xaalis bi dajaloo ci ' + an + '</span><b>' + F(total) + '</b></div>';
    if (S.admin) h += '<div class="row" style="margin-top:12px"><button class="btn petit" data-act="madd">+ Yokk tur</button>' + (S.membres.length ? '<button class="btn ligne petit" data-act="mimport">Yokk membres yi ñu bindu</button>' : '') + '</div><p class="muted">Bës ci benn case ngir wone ne nit ki joxe na weer wi.</p>';
    return h + '</section>';
  }

  // ---------- Kaamil (riwaya Warsh, 60 hizb) ----------
  var HZ = window.DMMW_HIZB || [], SAR = window.DMMW_SOURATES_AR || [], NAYA = window.DMMW_AYAS || [], SHZ = window.DMMW_SOURATE_HIZB || [];
  var aDefiler = null;
  function kaamil() {
    var k = C('kaamil');
    return { hizb: String(k.hizb || '').padEnd(60, '0').slice(0, 60), jukki: k.jukki || [], yoon: k.yoon || 0 };
  }
  function nbLus(k) { return (k.hizb.match(/1/g) || []).length; }
  function debutHizb(n) { var x = HZ[n - 1]; return x ? SOUR[x[0] - 1][0] + ' ' + x[1] : ''; }
  // Kaamil scanné (mushaf du Sénégal) : un dossier d'images par jukki ; window.DMMW_PAGES[j] = nombre de pages.
  var PAGES = window.DMMW_PAGES || {};
  function dernierJ() { var n = parseInt(localStorage.getItem('dmmw.jukki') || '1', 10); return n >= 1 && n <= 30 ? n : 1; }
  function pageKaamil() {
    var k = kaamil(), nlu = nbLus(k), pc = Math.round(nlu * 100 / 60), der = dernierJ();
    var h = '<h1 class="a">Kaamil</h1><section class="card a"><div class="row" style="justify-content:space-between"><b>Hizb yi ñu jàng</b><b>' + nlu + ' / 60</b></div>' +
      '<div class="barre"><i style="width:' + pc + '%"></i></div><p class="muted" style="margin:0 0 12px">Kaamil yi ñu jàng ba mat : <b>' + k.yoon + '</b></p>' +
      '<a class="btn plein" href="#/jukki/' + der + '">' + I.livre + (der > 1 ? ' Kontinye : Jukki ' + der : ' Jàng Kaamil bi') + '</a>' +
      (S.admin ? '<div class="row" style="margin-top:10px"><button class="btn ligne petit" data-act="kfin">Kaamil bi mat na</button></div>' : '') + '</section>';
    h += '<div class="kaaw-duo">' + kaaw('#/jukkiyi', 'Jukki yi (30)', 'الأَجْزَاءُ', 'Jukki yi', '30 jukki · 60 hizb') + kaaw('#/suuraat', 'Suuraat yi (114)', 'سُوَرُ القُرْآنِ', 'Suuraat yi', '114 suuraat') + '</div>';
    return h;
  }
  function pageJukkiYi() {
    var k = kaamil();
    var h = '<a class="retour" href="#/kaamil">' + I.retour + ' Kaamil</a><h1 class="a">Jukki yi (30)</h1><p class="muted" style="margin-top:-6px">Ñaari hizb ci jukki bu nekk · 60 hizb</p><div class="grille-j">';
    for (var i = 0; i < 30; i++) {
      var x = k.jukki[i] || {}, h1 = 2 * i + 1, h2 = h1 + 1, fini = k.hizb[h1 - 1] === '1' && k.hizb[h2 - 1] === '1';
      var arN = String(i + 1).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
      h += '<div class="kaaw jk' + (fini ? ' fini' : '') + '"><span class="kaaw-cadre">' +
        (S.admin ? '<button class="jk-edit" data-act="jukki" data-i="' + i + '" aria-label="Jox jukki ' + (i + 1) + '">✎</button>' : '') +
        '<span class="kaaw-haut">الجُزْءُ <span class="jk-n">' + arN + '</span></span>' +
        '<a class="kaaw-ovale" href="#/jukki/' + (i + 1) + '"><b>Jukki ' + (i + 1) + (fini ? ' ✓' : '') + '</b><small>' + esc(debutHizb(h1)) + '</small>' +
        '<span class="jk-hizb">' + [h1, h2].map(function (n) { var lu = k.hizb[n - 1] === '1'; return '<span class="' + (lu ? 'lu' : '') + '">' + (lu ? '✓ ' : '') + 'Hizb ' + n + '</span>'; }).join('') + '</span></a>' +
        '<span class="jk-nom">' + (x.nom ? esc(x.nom) : 'Kenn jëlagu ko') + '</span>' +
        (!x.nom ? '<button class="jk-jel" data-act="jjel" data-i="' + i + '">Maa ngi koy jël</button>' : x.uid === S.user.uid ? '<button class="jk-jel moi" data-act="jbayyi" data-i="' + i + '">Sama jukki · bàyyi ko</button>' : '') +
        '<a class="jk-jang" href="#/jukki/' + (i + 1) + '">Jàng</a></span></div>';
    }
    return h + '</div>';
  }
  // Bouton « couverture » qui ouvre la liste des 114 sourates.
  function kaaw(lien, label, ar, tur, ndaw) {
    return '<a class="kaaw a" href="' + lien + '" aria-label="' + label + '"><span class="kaaw-cadre"><span class="kaaw-haut">القُرْآنُ الكَرِيمُ</span>' +
      '<span class="kaaw-ovale"><span class="kaaw-ar">' + ar + '</span><b>' + tur + '</b><small>' + ndaw + '</small></span>' +
      '<span class="kaaw-bas">رِوَايَةُ وَرْشٍ</span></span></a>';
  }
  function plat(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[‘’'`ʿʾ\-\s]/g, '').replace(/^(al|an|ar|as|at|ad|adh|ash|az)(?=[a-z])/, ''); }
  function squelette(t) { return plat(t).replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1'); }
  function arPlat(t) { return String(t || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ''); }
  function pageSuuraat() {
    var h = '<a class="retour" href="#/kaamil">' + I.retour + ' Kaamil</a><h1 class="a">Suuraat yi (114)</h1>' +
      '<div class="recherche a"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="qSour" type="search" placeholder="Seet suuraat : Yaasin, Kahf, 36, الملك…" autocomplete="off" aria-label="Seet benn suuraat"></div>' +
      '<p class="muted" id="qVide" hidden>Gisuma benn suuraat bu mel noonu.</p><section class="card a" id="lSour">';
    SOUR.forEach(function (x, j) {
      var jk = Math.ceil(SHZ[j] / 2), ar = SAR[j] || x[1];
      h += '<a class="sour" href="#/jukki/' + jk + '" data-n="' + (j + 1) + '" data-l="' + esc(plat(x[0])) + '" data-s="' + esc(squelette(x[0])) + '" data-a="' + esc(arPlat(ar)) + '"><span class="n">' + (j + 1) + '</span><span class="nm"><b>' + esc(x[0]) + '</b><small class="muted">' + (NAYA[j] || '') + ' aaya · Jukki ' + jk + '</small></span><span class="ar">' + esc(ar) + '</span></a>';
    });
    return h + '</section>';
  }
  view.addEventListener('input', function (e) {
    if (e.target.id !== 'qSour') return;
    var q = e.target.value.trim(), ql = plat(q), qs = squelette(q), qa = arPlat(q), num = /^\d+$/.test(q) ? q : null, n = 0;
    var liste = document.getElementById('lSour'), rangs = [];
    Array.prototype.forEach.call(liste.querySelectorAll('.sour'), function (a) {
      var l = a.getAttribute('data-l'), sq = a.getAttribute('data-s'), ar = a.getAttribute('data-a'), r = 9;
      if (!q) r = 0;
      else if (num) r = a.getAttribute('data-n') === num ? 0 : 9;
      else if (ql && l === ql || qa && ar === qa) r = 0;           // nom exact
      else if (ql && l.indexOf(ql) === 0 || qa && ar.indexOf(qa) === 0) r = 1;   // début du nom
      else if (qs.length >= 2 && sq === qs) r = 2;                 // même squelette (Yaasin = Yâ-Sîn)
      else if (ql && l.indexOf(ql) >= 0 || qa && ar.indexOf(qa) >= 0) r = 3;
      else if (qs.length >= 2 && sq.indexOf(qs) >= 0) r = 4;
      a.hidden = r === 9; if (r < 9) n++;
      rangs.push([r, +a.getAttribute('data-n'), a]);
    });
    rangs.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).forEach(function (x) { liste.appendChild(x[2]); });
    document.getElementById('qVide').hidden = n > 0;
  });
  function pageJukki(j) {
    localStorage.setItem('dmmw.jukki', String(j));
    var k = kaamil(), h1 = 2 * j - 1, h2 = 2 * j, n = PAGES[j] || 0, x = k.jukki[j - 1] || {};
    var h = '<a class="retour" href="#/kaamil">' + I.retour + ' Kaamil</a>' +
      '<div class="jang-barre"><a class="btn ligne petit" href="#/jukki/' + (j - 1) + '"' + (j === 1 ? ' style="visibility:hidden"' : '') + '>‹</a>' +
      '<div class="jang-titre"><b>Jukki ' + j + '</b><small>Hizb ' + h1 + ' ak ' + h2 + (x.nom ? ' · ' + esc(x.nom) : '') + (n ? ' · ' + n + ' xët' : '') + '</small></div>' +
      '<a class="btn ligne petit" href="#/jukki/' + (j + 1) + '"' + (j === 30 ? ' style="visibility:hidden"' : '') + '>›</a></div>';
    if (n) {
      var d = ('0' + j).slice(-2);
      h += '<div class="xet-yi">';
      for (var p = 1; p <= n; p++) h += '<img class="xet" src="kaamil/jukki/' + d + '/' + ('00' + p).slice(-3) + '.webp" alt="Jukki ' + j + ', xët ' + p + '" loading="' + (p <= 2 ? 'eager' : 'lazy') + '" width="760" height="1037">';
      h += '</div>';
    } else {
      h += '<section class="card"><p>Xët yu jukki bii agsaguñu.</p></section>';
    }
    h += '<div class="jang-fin">' + [h1, h2].map(function (hn) {
      var lu = k.hizb[hn - 1] === '1';
      return S.admin || x.uid === S.user.uid ? '<button class="btn ' + (lu ? '' : 'or') + '" data-act="hlu" data-i="' + (hn - 1) + '">' + (lu ? '✓ Jàng nañ hizb ' + hn : S.admin ? 'Wone ne jàng nañ hizb ' + hn : 'Jàng naa hizb ' + hn) + '</button>' : (lu ? '<span class="tag">✓ Jàng nañ hizb ' + hn + '</span>' : '');
    }).join('') +
      '<div class="row" style="justify-content:space-between;width:100%">' + (j > 1 ? '<a class="btn ligne" href="#/jukki/' + (j - 1) + '">‹ Jukki ' + (j - 1) + '</a>' : '<span></span>') + (j < 30 ? '<a class="btn" href="#/jukki/' + (j + 1) + '">Jukki ' + (j + 1) + ' ›</a>' : '') + '</div></div>';
    return h;
  }
  // ---------- waxtu julli yi (Touba) ----------
  function decJulli() { return C('julli').dec || {}; }
  function jourJulli(d) { return window.DMMW_JULLI && window.adhan ? DMMW_JULLI.heuresJulli(window.adhan, d, decJulli()) : null; }
  function hm(t) { return t.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Dakar' }); }
  function dansMin(t) { var m = Math.max(0, Math.round((t - Date.now()) / 60000)); return m < 60 ? m + ' simili' : Math.floor(m / 60) + 'h ' + ('0' + m % 60).slice(-2); }
  function prochaineJulli() {
    var a = jourJulli(new Date()); if (!a) return null;
    var n = a.liste.filter(function (x) { return x.t > Date.now(); })[0];
    if (n) return n;
    var b = jourJulli(new Date(Date.now() + 864e5)); return b && b.liste[0];
  }
  function dateHijri() { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) { return ''; } }
  function ongletsJulli(r) {
    return '<div class="onglets a"><a href="#/julli" class="' + (r === '/julli' ? 'on' : '') + '">🕌 Waxtu julli yi</a><a href="#/mensualite" class="' + (r === '/mensualite' ? 'on' : '') + '">💳 Mensualité</a></div>';
  }
  function pageJulli() {
    var a = jourJulli(new Date());
    if (!a) return '<p class="muted">Waxtu julli yi mënuñu feeñ.</p>';
    var pj = prochaineJulli(), dj = localStorage.getItem('dmmw.julli') !== '0';
    var h = ongletsJulli('/julli') + '<div class="julli-hero a"><div class="jh-fond"></div><div class="jh-txt"><span class="jh-ar">السَّلَامُ عَلَيْكُمْ</span><b>Jàmm ak salaam, mbokk taalibe bi</b>' +
      '<small>' + esc(dateWo(new Date().toISOString().slice(0, 10))) + (dateHijri() ? ' · ' + dateHijri() : '') + '</small>' +
      '</div></div>' + (pj ? '<div class="jh-proch a"><small>Julli bi ci topp</small><b>' + pj.wo + ' <span>' + pj.ar + '</span></b><i>' + hm(pj.t) + ' · ci ' + dansMin(pj.t) + '</i></div>' : '');
    h += '<section class="card julli-liste a">';
    a.liste.forEach(function (x) {
      var passe = x.t <= Date.now(), on = pj && pj.id === x.id && pj.t.getDate() === x.t.getDate();
      h += '<div class="jl' + (on ? ' on' : '') + (passe ? ' passe' : '') + '"><span class="jl-n"><b>' + x.wo + '</b><small>' + x.ar + '</small></span><span class="jl-h">' + hm(x.t) + '</span></div>';
      if (x.id === 'fajr') h += '<div class="jl fenk"><span class="jl-n"><small>Jant bi di fenk</small></span><span class="jl-h">' + hm(a.fenk) + '</span></div>';
    });
    h += '<p class="muted" style="margin:10px 0 0;font-size:13px">Waxtu yi ci Touba lañu tegu.</p></section>';
    if (NOTIF.vapid) {
      h += '<section class="card a"><b>🔔 Notifications julli</b>' + (NOTIF.etat() === 'granted' ?
        '<p class="muted" style="margin:6px 0 10px">' + (dj ? 'Dinga jot benn message bu julli bu nekk jotee.' : 'Doo jot message bu julli jotee.') + '</p><button class="btn petit ' + (dj ? 'ligne' : 'plein') + '" data-act="jullinotif">' + (dj ? 'Tëj notifications julli' : 'Ubbi notifications julli') + '</button>' :
        '<p class="muted" style="margin:6px 0 0">Ubbil notifications yi ci page <a href="#/compte">Compte</a> ngir jot benn message bu julli jotee.</p>') + '</section>';
    }
    if (S.admin) h += '<div class="row" style="justify-content:center"><button class="btn ligne petit" data-act="jullidec">Soppi waxtu yi</button></div>';
    return h;
  }
  function editerJulli() {
    var d = decJulli(), a = jourJulli(new Date());
    ouvrir('<h2>Soppi waxtu julli yi</h2><p class="muted" style="margin-top:-6px">Yokk walla wàññi ay simili ci waxtu bi ñu xayma, ngir mu méngoo ak waxtu yi ñuy julli ci Touba.</p><form id="fJl">' +
      DMMW_JULLI.JULLI.map(function (j, i) { return '<label for="jd' + j.id + '">' + j.wo + ' (léegi : ' + hm(a.liste[i].t) + ')</label><input id="jd' + j.id + '" type="number" min="-60" max="180" step="1" value="' + (Number(d[j.id]) || 0) + '">'; }).join('') +
      '<small class="muted">Simili : ex. 60 = benn waxtu ci ginnaaw, -5 = 5 simili ci kanam.</small>' + boutons() + '</form>', function () {
      document.getElementById('fJl').onsubmit = function (e) {
        e.preventDefault(); var n = {};
        DMMW_JULLI.JULLI.forEach(function (j) { var x = Math.round(Number(v('jd' + j.id)) || 0); n[j.id] = Math.max(-60, Math.min(180, x)); });
        sauver('julli', { dec: n }).then(function () { fermer(); toast('Waxtu yi soppiku nañu'); });
      };
    });
  }

  // ---------- compte ----------
  function nomGroupe(id) { var g = GROUPES.filter(function (x) { return x.id === id; })[0]; return g ? g.nom : ''; }
  function pageCompte() {
    var m = S.membre;
    var h = '<h1>Sama compte</h1><section class="card"><b style="font-size:18px">' + esc(m.nom) + '</b><p class="muted" style="margin:4px 0 12px">' + esc(nomGroupe(m.kurel)) + ' · ' + esc(m.contact || S.user.email) + (S.admin ? ' · <span class="tag or">Responsable</span>' : '') + '</p>' +
      '<p class="muted" style="margin:0 0 12px;word-break:break-all">UID : <b style="user-select:all">' + esc(S.user.uid) + '</b> <button class="lien" data-act="copieruid">Copier</button></p>' + '<div class="row"><button class="btn ligne petit" data-act="profil">Soppi sama tur / kurel</button><button class="btn rouge petit" data-act="sortir">Génn</button></div></section>';
    h += blocNotifs();
    h += '<section class="card"><b>Def application bi ci sa écran</b><p class="muted" style="margin:6px 0 0">Android (Chrome) : menu ⋮ → « Ajouter à l’écran d’accueil ». iPhone (Safari) : bouton partage → « Sur l’écran d’accueil ».</p></section>';
    if (S.admin) {
      h += '<h2>Membres yi (' + S.membres.length + ')</h2><section class="card">';
      S.membres.forEach(function (x) {
        var resp = !!S.admins[x.uid], moi = x.uid === S.user.uid, chef = (window.DMMW_ADMIN_UIDS || []).indexOf(x.uid) >= 0;
        h += '<div class="membre"><span><b>' + esc(x.nom) + '</b><small>' + esc(nomGroupe(x.kurel)) + ' · ' + esc(x.contact || '') + '</small></span>' +
          (chef ? '<span class="tag or">Responsable bu mag</span>' : S.superAdmin && !moi ? '<button class="btn petit ' + (resp ? 'or' : 'ligne') + '" data-act="resp" data-uid="' + esc(x.uid) + '">' + (resp ? '✓ Responsable' : 'Def ko responsable') + '</button>' : (resp || (moi && S.admin) ? '<span class="tag or">Responsable</span>' : '')) + '</div>';
      });
      h += '</section>';
      if (S.superAdmin) h += '<p class="muted">Responsable yi mën nañ soppi affiche bi, programme yi, mensualité ak Kaamil.</p>';
    }
    return h;
  }

  // ---------- fenêtres ----------
  var modal = document.getElementById('modal');

  // ---------- écran d'accueil (intro) ----------
  // L'animation démarre toute seule, puis le bouton « Bismillah · Dugg » apparaît ; en appuyant dessus on entre.
  (function () {
    var el = document.getElementById('intro'), bt = document.getElementById('introBtn');
    if (!el || el.hidden || !bt) return;
    bt.onclick = function () {
      sessionStorage.setItem('dmmw.intro', '1');
      el.classList.add('sort'); setTimeout(function () { el.hidden = true; }, 700);
    };
  })();

  // ---------- mise à jour automatique ----------
  // L'application installée sur l'écran d'accueil garde l'ancienne page en mémoire : on compare
  // la version chargée (?v= du script) à version.json, lu sans cache, et on recharge si elle a changé.
  var VERSION = (function () { var sc = document.querySelector('script[src*="app.js?v="]'); var m = sc && /[?&]v=(\d+)/.exec(sc.getAttribute('src')); return m ? m[1] : ''; })();
  var majVue = false;
  function verifierVersion() {
    if (!VERSION || !window.fetch) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.v || d.v === VERSION || +d.v < +VERSION) return;
      var u = location.pathname + '?v=' + d.v + location.hash;
      var deja = sessionStorage.getItem('dmmw.maj') === d.v; // évite une boucle si le serveur n'est pas encore à jour
      if (modal.hidden && !deja) { sessionStorage.setItem('dmmw.maj', d.v); location.replace(u); return; }
      if (majVue) return; majVue = true;
      var b = document.createElement('button'); b.className = 'maj-ban'; b.textContent = '✨ Version bu bees am na — bës fii';
      b.onclick = function () { location.replace(u); }; document.body.appendChild(b);
    }).catch(function () {});
  }
  setTimeout(verifierVersion, 1500);
  setInterval(verifierVersion, 5 * 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') verifierVersion(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) verifierVersion(); });
  function ouvrir(html, lier) {
    modal.innerHTML = '<div class="boite" role="dialog" aria-modal="true">' + html + '</div>'; modal.hidden = false;
    modal.onclick = function (e) { if (e.target === modal || e.target.hasAttribute('data-fermer')) fermer(); };
    var f = modal.querySelector('input,textarea,select'); if (f && f.type !== 'file') setTimeout(function () { f.focus(); }, 50);
    if (lier) lier(modal);
  }
  function fermer() { modal.hidden = true; modal.innerHTML = ''; }
  function boutons(txt) { return '<p class="err" id="mErr"></p><div class="row fin"><button type="button" class="btn ligne" data-fermer>Bàyyi</button><button class="btn" type="submit">' + (txt || 'Denc') + '</button></div>'; }
  function v(id) { return (document.getElementById(id) || {}).value || ''; }

  function compresser(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var max = 1600, essai = 0, d;
        do {
          var r = Math.min(1, (max * 9 / 16) / img.width, max / img.height), c = document.createElement('canvas');
          c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var q = 0.85;
          do { d = c.toDataURL('image/jpeg', q); q -= 0.1; } while (d.length > 850000 && q > 0.45);
          max = Math.round(max * 0.8); essai++;
        } while (d.length > 850000 && essai < 6);
        res(d);
      };
      img.onerror = function () { rej(new Error('image')); };
      img.src = url;
    });
  }

  function editerAffiche() {
    var a = C('affiche'), nouvelle = null;
    ouvrir('<h2>Affiche guddi àjjuma</h2><form id="fAff">' +
      '<label for="fImg">Nataal affiche bi (format 9/16)</label><input id="fImg" type="file" accept="image/*">' +
      '<div class="apercu" id="apercu">' + (a.image ? '<img src="' + esc(a.image) + '" alt="">' : '') + '</div>' +
      '<label for="fTit">Tur</label><input id="fTit" maxlength="80" value="' + esc(a.titre || 'Guddi Àjjuma') + '">' +
      '<label for="fDate">Bés</label><input id="fDate" type="date" value="' + esc(a.date || '') + '">' +
      '<label for="fHeure">Waxtu</label><input id="fHeure" type="time" value="' + esc(a.heure || '') + '">' +
      '<label for="fLieu">Fan lay am</label><input id="fLieu" maxlength="120" value="' + esc(a.lieu || '') + '">' +
      '<label for="fDet">Leeral yeneen</label><textarea id="fDet" maxlength="1000">' + esc(a.details || '') + '</textarea>' +
      boutons() + '</form>', function () {
      document.getElementById('fImg').onchange = function () {
        var fi = this.files[0]; if (!fi) return;
        document.getElementById('apercu').innerHTML = '<p class="muted" style="padding:8px">Mu ngi ko waajal…</p>';
        compresser(fi).then(function (d) { nouvelle = d; document.getElementById('apercu').innerHTML = '<img src="' + d + '" alt="">'; })
          .catch(function () { document.getElementById('mErr').textContent = 'Nataal bii mënul a ubbiku.'; });
      };
      document.getElementById('fAff').onsubmit = function (e) {
        e.preventDefault();
        var d = { titre: v('fTit').trim(), date: v('fDate'), heure: v('fHeure'), lieu: v('fLieu').trim(), details: v('fDet').trim(), maj: FV.serverTimestamp() };
        if (nouvelle) d.image = nouvelle;
        sauver('affiche', d).then(function () {
          fermer(); toast('Affiche bi denc nañ ko');
          if (nouvelle) xibaar('affiche', 'Affiche ' + (d.titre || 'guddi àjjuma') + ' bu bees génn na', [d.date ? dateWo(d.date) : '', d.heure ? d.heure.replace(':', 'h') : '', d.lieu].filter(Boolean).join(' · '));
        });
      };
    });
  }

  // Lien audio d'un xasida : seulement http(s). Fichier audio direct → lecteur ; sinon (WhatsApp, YouTube, Drive…) → lien.
  function lienSur(u) { u = String(u || '').trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; }
  function audioDirect(u) { return /\.(mp3|m4a|aac|ogg|oga|opus|wav)(\?|#|$)/i.test(u); }
  function editerXasida(k, i) {
    var p = prog(k), x = i == null ? { statut: 'ko' } : p.xasidas[i];
    ouvrir('<h2>' + (i == null ? 'Yokk xasida' : 'Soppi xasida') + '</h2><form id="fX">' +
      '<label for="xT">Turu xasida bi</label><input id="xT" required maxlength="120" value="' + esc(x.titre || '') + '" placeholder="Ex : Jazbul Quluub">' +
      '<label for="xS">Ku ko jàng (source)</label><input id="xS" maxlength="120" value="' + esc(x.source || '') + '" placeholder="Ex : Serigne Bola Mbaye">' +
      '<label for="xA">Lien audio bi (bu am)</label><input id="xA" type="url" inputmode="url" maxlength="500" value="' + esc(x.audio || '') + '" placeholder="https://… (mp3, YouTube, Google Drive…)">' +
      '<label for="xSt">Répétition</label><select id="xSt"><option value="ko"' + (statut(x) === 'ko' ? ' selected' : '') + '>Répétéwuñu ko (rouge)</option><option value="en"' + (statut(x) === 'en' ? ' selected' : '') + '>Ñu ngi koy répété (orange)</option><option value="ok"' + (statut(x) === 'ok' ? ' selected' : '') + '>Répété nañ ko ba pare (vert)</option></select>' +
      boutons() + '</form>', function () {
      document.getElementById('fX').onsubmit = function (e) {
        e.preventDefault();
        var t = v('xT').trim(); if (!t) return;
        var au = v('xA').trim(); if (au && !lienSur(au)) { document.getElementById('mErr').textContent = 'Lien bi war na tambalee ci https://'; return; }
        var st = v('xSt'), n = { id: x.id || uid(), titre: t, source: v('xS').trim(), audio: au, statut: st, zone: '', depuis: st === 'en' ? (x.statut === 'en' && x.depuis ? x.depuis : Date.now()) : null, fini: st === 'ok' ? (x.statut === 'ok' && x.fini ? x.fini : Date.now()) : null };
        var l = p.xasidas.slice(); if (i == null) l.push(n); else l[i] = n;
        var change = statut(x) !== st && i != null || (i == null && st !== 'ko');
        sauver(k, { titre: p.titre, xasidas: l }).then(function () { fermer(); if (change) xibaarStatut(k, n); });
      };
    });
  }
  function majXasidas(k, f) { var p = prog(k), l = p.xasidas.slice(); f(l); return sauver(k, { titre: p.titre, xasidas: l }); }
  function nomK(k) { return KURELS[+k[1] - 1].nom; }
  // Xibaar : nouvelles (automatiques ou écrites par un responsable), 40 au plus.
  function xibaar(type, titre, texte, image) {
    var l = (C('xibaar').items || []).slice(), it = { id: uid(), type: type, titre: String(titre).slice(0, 160), texte: String(texte || '').slice(0, 1500), t: Date.now() };
    if (image && /^img\//.test(image)) it.image = image;
    l.push(it);
    l.sort(function (p, q) { return q.t - p.t; });
    return sauver('xibaar', { items: l.slice(0, 40) });
  }
  function xibaarStatut(k, x) {
    if (x.statut === 'ok') return xibaar('rep', nomK(k) + ' : « ' + x.titre + ' » répété nañ ko ba pare', x.source ? 'Jàng : ' + x.source : '');
    if (x.statut === 'en') return xibaar('en', nomK(k) + ' tambali na répété « ' + x.titre + ' »', x.zone || '');
  }
  function editerXibaar() {
    ouvrir('<h2>Xibaar bu bees</h2><form id="fXb"><label for="xbT">Tur</label><input id="xbT" required maxlength="160" placeholder="Ex : Ndaje kurel bi ci gaawu">' +
      '<label for="xbX">Leeral</label><textarea id="xbX" maxlength="1500"></textarea>' + boutons('Yónne') + '</form>', function () {
      document.getElementById('fXb').onsubmit = function (e) { e.preventDefault(); var t = v('xbT').trim(); if (t) xibaar('info', t, v('xbX').trim()).then(fermer); };
    });
  }

  function editerBanniere() {
    var b = C('banniere'), nouvelle = null;
    ouvrir('<h2>Bannière bi</h2><form id="fBn"><label for="bnImg">Nataal bi</label><input id="bnImg" type="file" accept="image/*">' +
      '<div class="apercu" id="bnAp">' + (b.image || b.large ? '<img src="' + esc(b.image || b.large) + '" alt="">' : '') + '</div>' +
      '<label for="bnT">Tur</label><input id="bnT" maxlength="100" value="' + esc(b.titre || '') + '">' +
      '<label for="bnX">Leeral (dina feeñ ci suuf nataal bi)</label><textarea id="bnX" maxlength="2000">' + esc(b.texte || '') + '</textarea>' + boutons() + '</form>', function () {
      document.getElementById('bnImg').onchange = function () {
        var fi = this.files[0]; if (!fi) return;
        compresser(fi).then(function (d) { nouvelle = d; document.getElementById('bnAp').innerHTML = '<img src="' + d + '" alt="">'; })
          .catch(function () { document.getElementById('mErr').textContent = 'Nataal bii mënul a ubbiku.'; });
      };
      document.getElementById('fBn').onsubmit = function (e) {
        e.preventDefault();
        var d = { titre: v('bnT').trim(), texte: v('bnX').trim() };
        if (nouvelle) { d.image = nouvelle; d.large = ''; }
        if (!nouvelle && !b.image && !b.large) { document.getElementById('mErr').textContent = 'Tànnal benn nataal.'; return; }
        sauver('banniere', d).then(function () { fermer(); toast('Bannière bi denc nañu ko'); if (nouvelle) xibaar('banniere', d.titre || 'Affiche bu bees', 'Mbokk taalibe bi, xool affiche bu bees bi.'); });
      };
    });
  }
  function editerNdaje(id) {
    var l = (C('ndaje').items || []).slice(), x = l.filter(function (y) { return y.id === id; })[0] || {};
    ouvrir('<h2>' + (id ? 'Soppi ndaje bi' : 'Ndaje bu bees') + '</h2><form id="fNd"><label for="ndT">Tur</label><input id="ndT" required maxlength="100" value="' + esc(x.titre || '') + '" placeholder="Ex : Ndaje kurel yi">' +
      '<label for="ndD">Bés</label><input id="ndD" type="date" value="' + esc(x.date || '') + '"><label for="ndH">Waxtu</label><input id="ndH" type="time" value="' + esc(x.heure || '') + '">' +
      '<label for="ndL">Fan</label><input id="ndL" maxlength="100" value="' + esc(x.lieu || '') + '"><label for="ndX">Leeral</label><textarea id="ndX" maxlength="800">' + esc(x.texte || '') + '</textarea>' + boutons() + '</form>', function () {
      document.getElementById('fNd').onsubmit = function (e) {
        e.preventDefault(); var t = v('ndT').trim(); if (!t) return;
        var n = { id: x.id || uid(), titre: t, date: v('ndD'), heure: v('ndH'), lieu: v('ndL').trim(), texte: v('ndX').trim() };
        if (id) l = l.map(function (y) { return y.id === id ? n : y; }); else l.push(n);
        var auj = new Date().toISOString().slice(0, 10);
        l = l.filter(function (y) { return !y.date || y.date >= auj; }).slice(-30);
        sauver('ndaje', { items: l }).then(function () {
          fermer();
          if (!id) xibaar('info', 'Ndaje : ' + t, [n.date ? dateWo(n.date) : '', n.heure ? n.heure.replace(':', 'h') : '', n.lieu].filter(Boolean).join(' · '));
        });
      };
    });
  }
  function editerTitre(k) {
    var p = prog(k);
    ouvrir('<h2>Turu programme bi</h2><form id="fPT"><label for="ptT">Tur</label><input id="ptT" required maxlength="80" value="' + esc(p.titre) + '">' + boutons() + '</form>', function () {
      document.getElementById('fPT').onsubmit = function (e) { e.preventDefault(); var t = v('ptT').trim(); if (t) sauver(k, { titre: t, xasidas: p.xasidas }).then(fermer); };
    });
  }

  function majLignes(f) {
    var g = S.groupe, an = S.annee, l = lignes(g, an); f(l);
    return db.collection('daara_paiements').doc(docPaie(g, an)).set({ groupe: g, annee: an, montant: (S.paiements[docPaie(g, an)] || {}).montant || MENS, lignes: l }, { merge: true })
      .catch(function (e) { toast(erreur(e)); });
  }
  function editerNomMens(i) {
    var l = lignes(S.groupe, S.annee), r = i == null ? { nom: '' } : l[i];
    ouvrir('<h2>' + (i == null ? 'Yokk tur ci ' : 'Soppi ci ') + nomGroupe(S.groupe) + '</h2><form id="fM"><label for="mN">Tur ak sant</label><input id="mN" required maxlength="60" value="' + esc(r.nom) + '">' +
      (i == null ? '' : '<p><button type="button" class="btn rouge petit" id="mDel">Far tur bii</button></p>') + boutons() + '</form>', function () {
      document.getElementById('fM').onsubmit = function (e) {
        e.preventDefault(); var n = v('mN').trim(); if (!n) return;
        majLignes(function (l2) { if (i == null) l2.push({ id: uid(), nom: n, mois: '000000000000' }); else l2[i] = Object.assign({}, l2[i], { nom: n }); }).then(fermer);
      };
      var d = document.getElementById('mDel');
      if (d) d.onclick = function () { if (confirm('Far ' + r.nom + ' ?')) majLignes(function (l2) { l2.splice(i, 1); }).then(fermer); };
    });
  }
  function importerMembres() {
    var g = S.groupe, l = lignes(g, S.annee), deja = {};
    l.forEach(function (r) { deja[String(r.nom).toLowerCase()] = 1; if (r.uid) deja[r.uid] = 1; });
    var nv = S.membres.filter(function (m) { return m.kurel === g && !deja[m.uid] && !deja[String(m.nom).toLowerCase()]; });
    if (!nv.length) { toast('Amul membre bu bees ci ' + nomGroupe(g)); return; }
    majLignes(function (l2) { nv.forEach(function (m) { l2.push({ id: uid(), uid: m.uid, nom: m.nom, mois: '000000000000' }); }); }).then(function () { toast(nv.length + ' tur yokk nañ leen'); });
  }

  function majKaamil(f) { var k = kaamil(); f(k); return sauver('kaamil', { hizb: k.hizb, jukki: k.jukki, yoon: k.yoon }); }
  function editerJukki(i) {
    var k = kaamil(), x = k.jukki[i] || {};
    var opts = S.membres.map(function (m) { return '<option value="' + esc(m.nom) + '">'; }).join('');
    ouvrir('<h2>Jukki ' + (i + 1) + '</h2><form id="fJ"><label for="jN">Ku ko jël (tur)</label><input id="jN" list="lMembres" maxlength="60" value="' + esc(x.nom || '') + '" placeholder="Tur ki jël jukki bi"><datalist id="lMembres">' + opts + '</datalist>' +
      '<label style="display:flex;gap:8px;align-items:center"><input id="jF" type="checkbox" style="width:auto"' + (x.fini ? ' checked' : '') + '> Jàng na ko ba jeex</label>' + boutons() + '</form>', function () {
      document.getElementById('fJ').onsubmit = function (e) {
        e.preventDefault();
        var nm = v('jN').trim(), mb = S.membres.filter(function (m) { return m.nom === nm; })[0];
        majKaamil(function (k2) { while (k2.jukki.length < 30) k2.jukki.push({}); k2.jukki[i] = { nom: nm, fini: document.getElementById('jF').checked }; if (mb) k2.jukki[i].uid = mb.uid; }).then(fermer);
      };
    });
  }
  function editerProfil() {
    var m = S.membre;
    ouvrir('<h2>Sama compte</h2><form id="fPr"><label for="prN">Tur ak sant</label><input id="prN" required maxlength="60" value="' + esc(m.nom) + '">' +
      '<label for="prK">Kurel</label><select id="prK">' + optionsKurel(m.kurel) + '</select>' + boutons() + '</form>', function () {
      document.getElementById('fPr').onsubmit = function (e) {
        e.preventDefault(); var n = v('prN').trim(); if (n.length < 2) return;
        db.collection('daara_membres').doc(S.user.uid).update({ nom: n, kurel: v('prK') }).then(fermer).catch(function (e2) { document.getElementById('mErr').textContent = erreur(e2); });
      };
    });
  }

  // ---------- actions ----------
  view.addEventListener('click', function (e) {
    var b = e.target.closest('[data-groupe],[data-annee],[data-filtre],[data-act]'); if (!b) return;
    if (b.hasAttribute('data-groupe')) { S.groupe = b.getAttribute('data-groupe'); rendreMaintenant(); return; }
    if (b.hasAttribute('data-annee')) { S.annee += +b.getAttribute('data-annee'); rendreMaintenant(); return; }
    if (b.hasAttribute('data-filtre')) { S.filtre = b.getAttribute('data-filtre'); rendreMaintenant(); return; }
    var a = b.getAttribute('data-act'), k = b.getAttribute('data-k'), i = b.hasAttribute('data-i') ? +b.getAttribute('data-i') : null;
    if (a === 'sortir') { auth.signOut(); location.hash = '#/'; return; }
    if (a === 'profil') return editerProfil();
    if (a === 'notifs') { activerNotifs(); return; }
    if (a === 'jullidec') { editerJulli(); return; }
    if (a === 'jullinotif') { localStorage.setItem('dmmw.julli', localStorage.getItem('dmmw.julli') === '0' ? '1' : '0'); enregistrerJeton().then(function () { toast(localStorage.getItem('dmmw.julli') === '0' ? 'Notifications julli tëj nañu' : 'Notifications julli ubbiku nañu'); }, function () { toast('Jéemaatal'); }); rendre(); return; }
    if (a === 'notifbye') { localStorage.setItem('dmmw.notifbye', '1'); rendre(); return; }
    if (a === 'copieruid') { (navigator.clipboard ? navigator.clipboard.writeText(S.user.uid) : Promise.reject()).then(function () { toast('UID bi copié na'); }, function () { toast('Tëj sa baram ci UID bi ngir copier ko'); }); return; }
    if (a === 'nyew') { var ca = cleAff(C('affiche')), dj = (S.presences[S.user.uid] || {}).cle === ca, ref0 = db.collection('daara_presences').doc(S.user.uid);
      (dj ? ref0.delete() : ref0.set({ cle: ca, t: Date.now() })).then(function () { toast(dj ? 'Dindi nañu sa tur' : 'Jërëjëf ! Bindees na la'); }, function (e2) { toast(erreur(e2)); }); return; }
    if (a === 'jjel' || a === 'jbayyi') { var kj = kaamil(), xj = kj.jukki[i] || {};
      if (a === 'jjel' && xj.nom) { toast('Keneen jël na ko ba noppi'); return; }
      if (a === 'jjel' && !confirm('Jël Jukki ' + (i + 1) + ' ? Yaa koy jàng ci Kaamil bii.')) return;
      if (a === 'jbayyi' && (xj.uid !== S.user.uid || !confirm('Bàyyi Jukki ' + (i + 1) + ' ?'))) return;
      majKaamil(function (k2) { while (k2.jukki.length < 30) k2.jukki.push({}); k2.jukki[i] = a === 'jjel' ? { nom: S.membre.nom, uid: S.user.uid } : {}; }); return; }
    if (a === 'hlu') { var kh = kaamil(), xh = kh.jukki[Math.floor(i / 2)] || {}; if (!S.admin && xh.uid !== S.user.uid) return;
      majKaamil(function (k2) { var t = k2.hizb.split(''); t[i] = t[i] === '1' ? '0' : '1'; k2.hizb = t.join(''); }); return; }
    if (!S.admin) return;
    switch (a) {
      case 'banniere': return editerBanniere();
      case 'banfar': if (confirm('Far bannière bi ?')) sauver('banniere', { image: '', large: '', titre: '', texte: '' }).then(function () { location.hash = '#/'; }); return;
      case 'ndadd': return editerNdaje(null);
      case 'ndedit': return editerNdaje(b.getAttribute('data-id'));
      case 'nddel': var idn = b.getAttribute('data-id'); if (confirm('Far ndaje bii ?')) sauver('ndaje', { items: (C('ndaje').items || []).filter(function (x) { return x.id !== idn; }) }); return;
      case 'affiche': return editerAffiche();
      case 'xadd': return editerXasida(k, null);
      case 'xedit': return editerXasida(k, i);
      case 'ptitre': return editerTitre(k);
      case 'xup': if (i > 0) majXasidas(k, function (l) { var t = l[i - 1]; l[i - 1] = l[i]; l[i] = t; }); return;
      case 'xdown': majXasidas(k, function (l) { if (i < l.length - 1) { var t = l[i + 1]; l[i + 1] = l[i]; l[i] = t; } }); return;
      case 'xdel': if (confirm('Far xasida « ' + prog(k).xasidas[i].titre + ' » ?')) majXasidas(k, function (l) { l.splice(i, 1); }); return;
      case 'xcycle': var nx; majXasidas(k, function (l) {
        var x = Object.assign({}, l[i]), s = statut(x); x.statut = s === 'ko' ? 'en' : s === 'en' ? 'ok' : 'ko';
        x.depuis = x.statut === 'en' ? Date.now() : null; x.fini = x.statut === 'ok' ? Date.now() : null; l[i] = nx = x;
      }).then(function () { xibaarStatut(k, nx); }); return;
      case 'xibadd': return editerXibaar();
      case 'xibdel': var id = b.getAttribute('data-id'); if (confirm('Far xibaar bii ?')) sauver('xibaar', { items: (C('xibaar').items || []).filter(function (x) { return x.id !== id; }) }); return;
      case 'mensbascule': var ouv = !mensOuverte();
        if (confirm(ouv ? 'Ubbi mensualité bi ? Ñépp dinañu gis tableau bi.' : 'Tëj mensualité bi ? Kenn du ko gis ba nga ubbiwaat ko.')) sauver('affiche', { mensOuvert: ouv }).then(function () { toast(ouv ? 'Mensualité bi ubbiku na' : 'Mensualité bi tëj na'); });
        return;
      case 'madd': return editerNomMens(null);
      case 'mnom': return editerNomMens(i);
      case 'mimport': return importerMembres();
      case 'mcase': var j = +b.getAttribute('data-j'); majLignes(function (l) {
        var r = Object.assign({}, l[i]), mo = String(r.mois || '').padEnd(12, '0').split(''); mo[j] = mo[j] === '1' ? '0' : '1'; r.mois = mo.join(''); l[i] = r;
      }); return;
      case 'jukki': return editerJukki(i);
      case 'kfin': var nk = kaamil().yoon + 1; if (confirm('Kaamil bi jeex na ? Dinañu yokk benn ci limu Kaamil yi te tambali bu bees (hizb yi ak jukki yi dinañu dellu ci tambali).')) majKaamil(function (k2) { k2.yoon++; k2.hizb = ''.padEnd(60, '0'); k2.jukki = []; })
        .then(function () { xibaar('kaamil', 'Kaamilu ayu bés bi mat na. Alhamdoulillah !', 'Kaamil n° ' + nk + ' jeex na. Jërëjëf ñi ci jàng.'); }); return;
      case 'resp': if (!S.superAdmin) return; var u = b.getAttribute('data-uid'), ref = db.collection('daara_admins').doc(u);
        (S.admins[u] ? ref.delete() : ref.set({ par: S.user.uid, le: FV.serverTimestamp() })).catch(function (e2) { toast(erreur(e2)); }); return;
    }
  });

  rendre();
})();
