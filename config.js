// Réglages du site de paris.
// 1) Colle ici la config de ton projet Firebase (voir LISEZMOI.md) pour que
//    toute la classe partage les mêmes données en temps réel.
//    Tant que firebase vaut null, le site tourne en « mode démo » sur un seul appareil.
// 2) Change le code admin avant de partager le lien !
window.PARIS_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCKp5PD-g0HeNVetEJyG6FnmLz2AiDHEso",
    authDomain: "geobet-2324b.firebaseapp.com",
    databaseURL: "https://geobet-2324b-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "geobet-2324b",
    appId: "1:392291102484:web:35425492104cc9e9935c01"
  },
  /* Exemple :
  firebase: {
    apiKey: "AIza...",
    authDomain: "mon-projet.firebaseapp.com",
    databaseURL: "https://mon-projet-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "mon-projet",
    appId: "1:123:web:abc"
  },
  */
  adminCode: "geo2026",
  room: "classe"
};
