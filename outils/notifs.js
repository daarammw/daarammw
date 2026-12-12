// DAARA MMW — envoi des notifications (lancé par GitHub Actions toutes les 5 minutes).
// Lit les nouveaux « xibaar » (affiche guddi àjjuma, xibaar des responsables, répétitions, Kaamil mat)
// et les envoie à tous les téléphones inscrits. La clé de service vient du secret FIREBASE_SA.
const admin = require('firebase-admin');
if (!process.env.FIREBASE_SA) { console.log('Secret FIREBASE_SA absent : rien à faire.'); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const SITE = 'https://daarammw.github.io/daarammw/';
const TYPES = ['affiche', 'info', 'kaamil', 'rep', 'en'];

function message(x, aff) {
  const plus = x.texte ? ' · ' + x.texte : '';
  switch (x.type) {
    case 'affiche': {
      const tur = aff.titre || 'Guddi àjjuma';
      return { title: '🌙 ' + tur, body: 'Mbokk taalibe bi, ' + tur.toLowerCase() + ' am na' + (x.texte ? ' : ' + x.texte : '') + '. Bësal fii ngir gis affiche bi.' };
    }
    case 'rep': return { title: '✅ Répétition pare na', body: x.titre + plus };
    case 'en': return { title: '🔔 Répétition tambali na', body: x.titre + plus };
    case 'kaamil': return { title: '📖 Kaamil bi mat na', body: x.titre + plus };
    default: return { title: '📢 ' + x.titre, body: x.texte || 'DAARA MMW' };
  }
}

(async () => {
  const items = ((await db.doc('daara_contenu/xibaar').get()).data() || {}).items || [];
  const maxT = items.reduce((m, x) => Math.max(m, x.t || 0), 0);
  const ref = db.doc('daara_systeme/notifs'), marque = (await ref.get()).data();
  if (!marque) { await ref.set({ dernier: maxT }); console.log('Premier passage : repère enregistré.'); return; }
  const nouveaux = items.filter(x => x.t > marque.dernier && TYPES.includes(x.type)).sort((a, b) => a.t - b.t).slice(-5);
  if (maxT > marque.dernier) await ref.set({ dernier: maxT }); // marquer avant d'envoyer : jamais deux fois
  if (!nouveaux.length) { console.log('Rien de nouveau.'); return; }
  const aff = (await db.doc('daara_contenu/affiche').get()).data() || {};
  const jetons = (await db.collection('daara_jetons').get()).docs.map(d => d.id);
  console.log(nouveaux.length + ' message(s), ' + jetons.length + ' téléphone(s).');
  for (const x of nouveaux) {
    const n = message(x, aff);
    for (let i = 0; i < jetons.length; i += 500) {
      const lot = jetons.slice(i, i + 500);
      const r = await admin.messaging().sendEachForMulticast({
        tokens: lot, notification: n,
        webpush: { notification: { icon: SITE + 'img/icon-192.png', badge: SITE + 'img/icon-192.png', tag: 'dmmw-' + x.id }, fcmOptions: { link: SITE } }
      });
      const morts = [];
      r.responses.forEach((rep, j) => { const c = rep.error && rep.error.code; if (c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token' || c === 'messaging/invalid-argument') morts.push(lot[j]); });
      await Promise.all(morts.map(t => db.collection('daara_jetons').doc(t).delete()));
      console.log('« ' + n.title + ' » : ' + r.successCount + ' envoyé(s), ' + r.failureCount + ' échec(s), ' + morts.length + ' jeton(s) supprimé(s).');
    }
  }
})().catch(e => { console.error(e); process.exit(1); });
