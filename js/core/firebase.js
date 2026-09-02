// Firebase setup for DurfSheets (Realtime Database + Auth).
//
// This module owns creating the Firebase singletons and is the single place the
// rest of the app imports the Firebase SDK from. Re-exporting the SDK functions
// here means feature modules import `ref`, `set`, `onValue` and friends from one
// local path instead of repeating the versioned CDN URL in every file - so the
// SDK version is bumped in exactly one place.
//
// The live instances are stored on the `fb` object in core/state.js rather than
// exported as bindings, because ES module exports are read-only to importers and
// these are assigned after load, inside initFirebase().
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-app.js";
import {
    getDatabase, child, set, update, remove, get, ref, push, onValue,
    onChildAdded, onChildChanged, off, increment, serverTimestamp, onDisconnect
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-database.js";
import {
    getAuth, sendPasswordResetEmail, updateProfile, signInWithPopup,
    signInAnonymously, GoogleAuthProvider, signOut, deleteUser,
    fetchSignInMethodsForEmail, signInWithEmailAndPassword,
    createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js";

import { betaType, firebaseConfigBeta, firebaseConfigPrivate } from './config.js?v=21';
import { fb } from './state.js?v=21';

/**
 * Create the Firebase app, database and auth singletons and store them on `fb`.
 * Selects the project via `betaType` in core/config.js.
 */
export function initFirebase() {
    fb.app = initializeApp(betaType == "internal" ? firebaseConfigPrivate : firebaseConfigBeta);
    fb.db = getDatabase(fb.app);
    fb.auth = getAuth(fb.app);
    return fb;
}

// Re-exported Firebase SDK surface, so feature modules have a single import path.
export {
    initializeApp,
    getDatabase, child, set, update, remove, get, ref, push, onValue,
    onChildAdded, onChildChanged, off, increment, serverTimestamp, onDisconnect,
    getAuth, sendPasswordResetEmail, updateProfile, signInWithPopup,
    signInAnonymously, GoogleAuthProvider, signOut, deleteUser,
    fetchSignInMethodsForEmail, signInWithEmailAndPassword,
    createUserWithEmailAndPassword
};
