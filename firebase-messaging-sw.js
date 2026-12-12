// DAARA MMW — service worker des notifications (Firebase Cloud Messaging).
// Les notifications sont affichées par le SDK ; un clic ouvre le lien « fcmOptions.link » du message.
importScripts('vendor/firebase/firebase-app-compat.js', 'vendor/firebase/firebase-messaging-compat.js', 'config.js');
firebase.initializeApp(self.DMMW_FIREBASE);
firebase.messaging();
