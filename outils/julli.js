// DAARA MMW — notification à l'heure de chaque prière (Touba). Lancé par GitHub Actions toutes les 5 minutes :
// si une prière tombe dans les 12 prochaines minutes (ou vient de passer), le script attend l'heure exacte puis envoie.
const admin = require('firebase-admin');
const adhan = require('../vendor/adhan.umd.min.js');
const { heuresJulli } = require('../julli-commun.js');
if (!process.env.FIREBASE_SA) { console.log('Secret FIREBASE_SA absent : rien à faire.'); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const SITE = 'https://daarammw.github.io/daarammw/';
const AVANT = 12 * 60000, APRES = 25 * 60000;
const hm = t => t.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Dakar' });

(async () => {
  const dec = ((await db.doc('daara_contenu/julli').get()).data() || {}).dec || {};
  const now = Date.now();
  const liste = [new Date(now - 864e5), new Date(now), new Date(now + 864e5)].flatMap(d => heuresJulli(adhan, d, dec).liste);
  const j = liste.find(x => x.t.getTime() > now - APRES && x.t.getTime() < now + AVANT);
  if (!j) { console.log('Pas de prière proche.'); return; }
  const cle = j.t.toISOString().slice(0, 10) + '_' + j.id, ref = db.doc('daara_systeme/julli');
  if (((await ref.get()).data() || {}).dernier === cle) { console.log('Déjà envoyé : ' + cle); return; }
  const attente = j.t.getTime() - Date.now();
  if (attente > 0) { console.log('Attente ' + Math.round(attente / 1000) + ' s pour ' + j.wo); await new Promise(r => setTimeout(r, attente)); }
  await ref.set({ dernier: cle });
  const jetons = (await db.collection('daara_jetons').get()).docs.filter(d => d.data().julli !== false).map(d => d.id);
  const n = { title: '🕌 ' + j.wo + ' · ' + hm(j.t), body: 'Waxtu julli ' + j.wo + ' (' + j.ar + ') jot na ci Touba. Yàlla nangu sunu julli.' };
  for (let i = 0; i < jetons.length; i += 500) {
    const lot = jetons.slice(i, i + 500);
    const r = await admin.messaging().sendEachForMulticast({ tokens: lot, notification: n,
      webpush: { notification: { icon: SITE + 'img/icon-192.png', badge: SITE + 'img/icon-192.png', tag: 'dmmw-julli' }, fcmOptions: { link: SITE + '#/julli' } } });
    const morts = [];
    r.responses.forEach((rep, k) => { const c = rep.error && rep.error.code; if (c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token') morts.push(lot[k]); });
    await Promise.all(morts.map(t => db.collection('daara_jetons').doc(t).delete()));
    console.log(n.title + ' : ' + r.successCount + ' envoyé(s), ' + r.failureCount + ' échec(s).');
  }
})().catch(e => { console.error(e); process.exit(1); });
