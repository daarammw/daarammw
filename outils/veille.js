// DAARA MMW — veille des notifications (GitHub Actions, ~6 h par lancement, relancé chaque heure).
// • Écoute en direct le document des xibaar : chaque nouveau xibaar part tout de suite en notification.
// • Programme une notification à l'heure exacte de chaque prière (Touba).
const admin = require('firebase-admin');
const adhan = require('../vendor/adhan.umd.min.js');
const { heuresJulli } = require('../julli-commun.js');
if (!process.env.FIREBASE_SA) { console.log('Secret FIREBASE_SA absent : rien à faire.'); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const SITE = 'https://daarammw.github.io/daarammw/';
const DUREE = (Number(process.env.DUREE_MIN) || 350) * 60000, FIN = Date.now() + DUREE;
const TYPES = ['affiche', 'info', 'kaamil', 'rep', 'en', 'banniere'];
// Image d'une notification : seulement un fichier du site (pas une image collée en data:).
const img = p => (p && /^img\/[\w./-]+\.(jpg|jpeg|png|webp)$/.test(p) ? SITE + p : undefined);
const hm = t => t.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Dakar' });
const log = m => console.log(new Date().toISOString().slice(11, 19) + ' ' + m);

async function envoyer(n, lien, tag, filtre) {
  const docs = (await db.collection('daara_jetons').get()).docs.filter(d => !filtre || filtre(d.data()));
  const jetons = docs.map(d => d.id);
  let ok = 0, ko = 0;
  for (let i = 0; i < jetons.length; i += 500) {
    const lot = jetons.slice(i, i + 500);
    const { image, ...txt } = n;
    const r = await admin.messaging().sendEachForMulticast({ tokens: lot, notification: image ? { ...txt, imageUrl: image } : txt,
      webpush: { notification: { icon: SITE + 'img/icon-192.png', badge: SITE + 'img/icon-192.png', tag, ...(image ? { image } : {}) }, fcmOptions: { link: lien } } });
    ok += r.successCount; ko += r.failureCount;
    const morts = [];
    r.responses.forEach((rep, k) => { const c = rep.error && rep.error.code; if (c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token') morts.push(lot[k]); else if (c) log('erreur ' + c); });
    await Promise.all(morts.map(t => db.collection('daara_jetons').doc(t).delete()));
  }
  log('« ' + n.title + ' » → ' + jetons.length + ' téléphone(s) : ' + ok + ' envoyé(s), ' + ko + ' échec(s).');
}

function message(x, aff) {
  const plus = x.texte ? ' · ' + x.texte : '';
  switch (x.type) {
    case 'affiche': { const tur = aff.titre || 'Guddi àjjuma'; return { title: '🌙 ' + tur, body: 'Mbokk taalibe bi, ' + tur.toLowerCase() + ' am na' + (x.texte ? ' : ' + x.texte : '') + '. Bësal fii ngir gis affiche bi.', image: img(aff.image) }; }
    case 'banniere': return { title: '📣 ' + x.titre, body: (x.texte || 'Mbokk taalibe bi, xool affiche bu bees bi.') + ' Bësal fii ngir gis affiche bi.', image: img(x.image) };
    case 'rep': return { title: '✅ Répétition pare na', body: x.titre + plus };
    case 'en': return { title: '🔔 Répétition tambali na', body: x.titre + plus };
    case 'kaamil': return { title: '📖 Kaamil bi mat na', body: x.titre + plus };
    default: return { title: '📢 ' + x.titre, body: x.texte || 'DAARA MMW' };
  }
}

// --- xibaar en direct ---
let file = Promise.resolve();
function surXibaar(snap) {
  file = file.then(async () => {
    const items = (snap.data() || {}).items || [];
    const maxT = items.reduce((m, x) => Math.max(m, x.t || 0), 0);
    const ref = db.doc('daara_systeme/notifs'), marque = (await ref.get()).data();
    if (!marque) { await ref.set({ dernier: maxT }); return; }
    const nouveaux = items.filter(x => x.t > marque.dernier && TYPES.includes(x.type)).sort((a, b) => a.t - b.t).slice(-5);
    if (maxT > marque.dernier) await ref.set({ dernier: maxT });
    if (!nouveaux.length) return;
    const aff = (await db.doc('daara_contenu/affiche').get()).data() || {};
    for (const x of nouveaux) await envoyer(message(x, aff), x.type === 'banniere' ? SITE + '#/banniere' : SITE, 'dmmw-' + x.id);
  }).catch(e => log('xibaar : ' + e.message));
}

// --- prières ---
const minuteurs = [];
async function programmerJulli() {
  minuteurs.splice(0).forEach(clearTimeout);
  const dec = ((await db.doc('daara_contenu/julli').get()).data() || {}).dec || {};
  const now = Date.now();
  const liste = [new Date(now), new Date(now + 864e5)].flatMap(d => heuresJulli(adhan, d, dec).liste)
    .filter(j => j.t.getTime() > now - 10 * 60000 && j.t.getTime() < FIN);
  for (const j of liste) {
    minuteurs.push(setTimeout(() => envoyerJulli(j).catch(e => log('julli : ' + e.message)), Math.max(0, j.t.getTime() - Date.now())));
    log('Programmé : ' + j.wo + ' à ' + hm(j.t));
  }
}
async function envoyerJulli(j) {
  const cle = j.t.toISOString().slice(0, 10) + '_' + j.id, ref = db.doc('daara_systeme/julli');
  const fait = await db.runTransaction(async tx => { const d = (await tx.get(ref)).data() || {}; if (d.dernier === cle) return true; tx.set(ref, { dernier: cle }); return false; });
  if (fait) return;
  await envoyer({ title: '🕌 ' + j.wo + ' · ' + hm(j.t), body: 'Waxtu julli ' + j.wo + ' (' + j.ar + ') jot na ci Touba. Yàlla nangu sunu julli.' }, SITE + '#/julli', 'dmmw-julli', d => d.julli !== false);
}

(async () => {
  log('Veille jusqu’à ' + new Date(FIN).toISOString().slice(11, 16) + ' UTC');
  const stop = db.doc('daara_contenu/xibaar').onSnapshot(surXibaar, e => log('écoute : ' + e.message));
  // (l'écoute appelle programmerJulli une première fois tout de suite, puis à chaque réglage des heures)
  let fileJ = Promise.resolve();
  const stopJ = db.doc('daara_contenu/julli').onSnapshot(() => { fileJ = fileJ.then(programmerJulli).catch(e => log('julli : ' + e.message)); }, () => {});
  await new Promise(r => setTimeout(r, FIN - Date.now()));
  stop(); stopJ(); minuteurs.forEach(clearTimeout); await file;
  log('Fin de la veille.'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
