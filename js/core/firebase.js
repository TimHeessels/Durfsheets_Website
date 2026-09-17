import { initializeApp } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-app.js";
import {
    getDatabase, child, set, update, remove, get, ref, push, onValue,
    onChildAdded, onChildChanged, off, increment, serverTimestamp, onDisconnect
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-database.js";
import {
    getAuth, sendPasswordResetEmail, updateProfile, signInWithPopup,
    signInAnonymously, GoogleAuthProvider, signOut, deleteUser,
    fetchSignInMethodsForEmail, signInWithEmailAndPassword,
    createUserWithEmailAndPassword, linkWithPopup, linkWithCredential,
    EmailAuthProvider
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js";

import { betaType, firebaseConfigBeta, firebaseConfigPrivate } from './config.js?v=35';
import { fb } from './state.js?v=35';

export function initFirebase() {
    fb.app = initializeApp(betaType == "internal" ? firebaseConfigPrivate : firebaseConfigBeta);
    fb.db = getDatabase(fb.app);
    fb.auth = getAuth(fb.app);
    return fb;
}

export {
    initializeApp,
    getDatabase, child, set, update, remove, get, ref, push, onValue,
    onChildAdded, onChildChanged, off, increment, serverTimestamp, onDisconnect,
    getAuth, sendPasswordResetEmail, updateProfile, signInWithPopup,
    signInAnonymously, GoogleAuthProvider, signOut, deleteUser,
    fetchSignInMethodsForEmail, signInWithEmailAndPassword,
    createUserWithEmailAndPassword, linkWithPopup, linkWithCredential,
    EmailAuthProvider
};
