
//Run to update caching stuff
//node tools/bump-cache.mjs --bump     # routine deploy: increment + rewrite
//node tools/bump-cache.mjs            # sync markers to current cacheVersion
//node tools/bump-cache.mjs --check    # report only, exit 1 if stale
export const applicationVersion = 28;

//Cache marker only - bump for any file change, independent of the release number
export const cacheVersion = 76;

export const firebaseConfig = {
    apiKey: "AIzaSyDGWUcWtaqo_lxqGol7vXXReHjxLhPrdqE",
    authDomain: "durfsheetsbeta.firebaseapp.com",
    databaseURL: "https://durfsheetsbeta-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "durfsheetsbeta",
    storageBucket: "durfsheetsbeta.firebasestorage.app",
    messagingSenderId: "44553388954",
    appId: "1:44553388954:web:e6ca8cc26967eadcfb7023",
    measurementId: "G-FEHT4FE529"
};

export const IMGUR_CLIENT_ID = 'bf5edc870b2235b';

//Owlbear Rodeo extension manifest, copied by the GM tools Owlbear tab
export const owlbearExtensionURL = "https://timheessels.github.io/Durfsheets_Owlbear/owlbeartest/manifest.json";
