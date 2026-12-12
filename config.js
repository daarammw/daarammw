// DAARA MMW — configuration (publique : elle identifie le projet Firebase, ce n'est pas un secret).
self.DMMW_FIREBASE = {
  apiKey: 'AIzaSyD8fyCItA3kJOob6YWEHAxX07EXxD5yyZs',
  authDomain: 'daara-mmw.firebaseapp.com',
  projectId: 'daara-mmw',
  storageBucket: 'daara-mmw.firebasestorage.app',
  messagingSenderId: '878101612137',
  appId: '1:878101612137:web:c5a2e595c2f581580a44f8'
};
// Numéro du responsable principal : il gère l'application et nomme les autres responsables.
self.DMMW_ADMIN_TEL = '776068552';
// Comptes responsables principaux (UID Firebase, visible dans Authentication → Utilisateurs).
self.DMMW_ADMIN_UIDS = ['d9ZFKWIieZgRMDGOpatmLhl0Fee2'];
// Montant de la mensualité (francs CFA).
self.DMMW_MENSUALITE = 2000;
// Clé publique « Web Push » (Firebase → Paramètres du projet → Cloud Messaging → Certificats Web Push).
self.DMMW_VAPID = 'BKZRJjCW2HOZVMGy0VIhDqujOxpyOOQi5_Lui_Iri-vffAuMm74hudvMhUnzZ6WgVOwsYkJJhf2MOOo7S_hsMjY';
// Son joué à l'ouverture (xasida court, 5 à 30 secondes), ex. 'audio/intro.mp3'. Vide = pas de son.
self.DMMW_INTRO_AUDIO = 'audio/intro.m4a';
