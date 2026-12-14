// DAARA MMW — publie la bannière de l'accueil décrite dans outils/banniere.json (lancé à la main dans GitHub Actions).
const admin = require('firebase-admin');
const b = require('./banniere.json');
if (!process.env.FIREBASE_SA) { console.log('Secret FIREBASE_SA absent.'); process.exit(1); }
const ok = p => /^img\/banniere\/[\w.-]+\.(jpg|jpeg|png|webp)$/.test(p || '');
if (!ok(b.image) || (b.large && !ok(b.large))) { console.log('Chemins invalides.'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
(async () => {
  await db.collection('daara_contenu').doc('banniere').set({ image: b.image, large: b.large || '', titre: String(b.titre || '').slice(0, 100), texte: String(b.texte || '').slice(0, 2000) });
  console.log('Bannière publiée : ' + b.image);
  if (!b.message) return;
  let envoi = false;
  // Xibaar (et donc notification avec l'image) annonçant la bannière.
  const ref = db.collection('daara_contenu').doc('xibaar');
  await db.runTransaction(async tr => {
    const items = ((await tr.get(ref)).data() || {}).items || [];
    if (items.some(x => x.type === 'banniere' && x.image === (b.large || b.image) && x.titre === b.titre)) return console.log('Xibaar déjà envoyé.');
    const t = Date.now();
    items.push({ id: t.toString(36) + 'bn', type: 'banniere', titre: String(b.titre).slice(0, 160), texte: String(b.message).slice(0, 300), image: b.large || b.image, t });
    items.sort((p, q) => q.t - p.t);
    tr.set(ref, { items: items.slice(0, 40) }, { merge: true });
    // Ce script envoie lui-même la notification : la veille ne doit pas la renvoyer.
    tr.set(db.doc('daara_systeme/notifs'), { dernier: t });
    envoi = true;
  });
  if (!envoi) return;
  const SITE = 'https://daarammw.github.io/daarammw/', image = SITE + (b.large || b.image);
  const jetons = (await db.collection('daara_jetons').get()).docs.map(d => d.id);
  let ok = 0, ko = 0;
  for (let i = 0; i < jetons.length; i += 500) {
    const r = await admin.messaging().sendEachForMulticast({ tokens: jetons.slice(i, i + 500),
      notification: { title: '📣 ' + b.titre, body: b.message, imageUrl: image },
      webpush: { notification: { icon: SITE + 'img/icon-192.png', badge: SITE + 'img/icon-192.png', image, tag: 'dmmw-banniere' }, fcmOptions: { link: SITE + '#/banniere' } } });
    ok += r.successCount; ko += r.failureCount;
  }
  console.log('Notification : ' + jetons.length + ' téléphone(s), ' + ok + ' envoyée(s), ' + ko + ' échec(s).');
})().catch(e => { console.error(e.message); process.exit(1); });
