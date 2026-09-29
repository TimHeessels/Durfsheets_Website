
//Run to update caching stuff
//node tools/bump-cache.mjs --bump     # routine deploy: increment + rewrite
//node tools/bump-cache.mjs            # sync markers to current cacheVersion
//node tools/bump-cache.mjs --check    # report only, exit 1 if stale
export const applicationVersion = 25;

//Cache marker only - bump for any file change, independent of the release number
export const cacheVersion = 41;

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
