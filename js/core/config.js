// Application configuration for DurfSheets.
//
// NOTE: the Firebase config and the Imgur client id below are shipped to the
// browser and were already public in the previous single-file app.js. Moving
// them here does not change their exposure, but it also does not make this file
// a secret store - do not add anything here that must stay private.

// `applicationVersion` is USER-FACING: it drives the changelog loop, the version
// string in Credits, and LastSeenVersion in Firebase. Bumping it shows every user
// an "updated" popup, so do not bump it merely to bust a cache.
export const applicationVersion = 20;

// Selects which Firebase project the app talks to.
//   "internal" -> firebaseConfigPrivate (private/internal testing)
//   anything else -> firebaseConfigBeta (public beta)
// This is the deploy-time switch between the two projects: change it here and
// re-upload. Consumed once, in SetupApp() in app.js.
export const betaType = "internal"; //internal or external

export const firebaseConfigBeta = {
    apiKey: "AIzaSyDGWUcWtaqo_lxqGol7vXXReHjxLhPrdqE",
    authDomain: "durfsheetsbeta.firebaseapp.com",
    databaseURL: "https://durfsheetsbeta-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "durfsheetsbeta",
    storageBucket: "durfsheetsbeta.firebasestorage.app",
    messagingSenderId: "44553388954",
    appId: "1:44553388954:web:e6ca8cc26967eadcfb7023",
    measurementId: "G-FEHT4FE529"
};

export const firebaseConfigPrivate = {
    apiKey: "AIzaSyA1DkZmjDaC2ACPRGYfLoNhhqwHMGH6RMg",
    authDomain: "durfsheets.firebaseapp.com",
    databaseURL: "https://durfsheets-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "durfsheets",
    storageBucket: "durfsheets.firebasestorage.app",
    messagingSenderId: "598898464221",
    appId: "1:598898464221:web:2fdb3af2132fd47b969234",
    measurementId: "G-P8P1N1DSMP"
};

export const IMGUR_CLIENT_ID = 'bf5edc870b2235b';
