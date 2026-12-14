// DAARA MMW — publie la bannière de l'accueil décrite dans outils/banniere.json (lancé à la main dans GitHub Actions).
const admin = require('firebase-admin');
const b = require('./banniere.json');
if (!process.env.FIREBASE_SA) { console.log('Secret FIREBASE_SA absent.'); process.exit(1); }
const ok = p => /^img\/banniere\/[\w.-]+\.(jpg|jpeg|png|webp)$/.test(p || '');
if (!ok(b.image) || (b.large && !ok(b.large))) { console.log('Chemins invalides.'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
admin.firestore().collection('daara_contenu').doc('banniere')
  .set({ image: b.image, large: b.large || '', titre: String(b.titre || '').slice(0, 100), texte: String(b.texte || '').slice(0, 2000) })
  .then(() => console.log('Bannière publiée : ' + b.image), e => { console.error(e.message); process.exit(1); });
