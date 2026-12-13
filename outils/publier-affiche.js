// DAARA MMW — publie une affiche guddi àjjuma depuis le dépôt (lancé à la main dans GitHub Actions).
// Remplace l'affiche actuelle (image, date, heure) et ajoute le xibaar qui déclenche la notification.
const admin = require('firebase-admin');
if (!process.env.FIREBASE_SA) { console.log('Secret FIREBASE_SA absent.'); process.exit(1); }
const { IMAGE, DATE, HEURE, TITRE } = process.env;
if (!/^img\/affiches\/[\w.-]+\.(jpg|jpeg|png|webp)$/.test(IMAGE || '') || !/^\d{4}-\d{2}-\d{2}$/.test(DATE || '') || !/^\d{2}:\d{2}$/.test(HEURE || '')) { console.log('Paramètres invalides.'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = admin.firestore();
const JOURS = ['Dibéer', 'Altine', 'Talaata', 'Àllarba', 'Alxames', 'Àjjuma', 'Gaawu'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
(async () => {
  const titre = TITRE || 'Guddi Àjjuma';
  const d = new Date(DATE + 'T12:00:00Z');
  const quand = JOURS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ' · ' + HEURE.replace(':', 'h');
  await db.collection('daara_contenu').doc('affiche').set({ titre, date: DATE, heure: HEURE, image: IMAGE, details: '', maj: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  const ref = db.collection('daara_contenu').doc('xibaar');
  await db.runTransaction(async tr => {
    const items = ((await tr.get(ref)).data() || {}).items || [];
    items.push({ id: Date.now().toString(36) + 'gh', type: 'affiche', titre: 'Affiche ' + titre + ' bu bees génn na', texte: quand, t: Date.now() });
    items.sort((p, q) => q.t - p.t);
    tr.set(ref, { items: items.slice(0, 40) }, { merge: true });
  });
  console.log('Affiche publiée : ' + IMAGE + ' (' + quand + ')');
})().catch(e => { console.error(e.message); process.exit(1); });
