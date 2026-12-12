import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from './firebase.js';

function ensureConfigured() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* values to frontend/.env');
  }
}

const MESSAGES = {
  'auth/invalid-email': 'That email address is invalid.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'No account found with that email.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/email-already-in-use': 'That email is already registered.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
  'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
  'auth/account-exists-with-different-credential':
    'This email is already linked to another sign-in method.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase.',
  'auth/unauthorized-domain': 'Google sign-in is not enabled for this site. Ask the site administrator to add this domain in Firebase Authentication.',
  'auth/popup-blocked': 'Your browser blocked Google sign-in. Allow pop-ups for this site and try again.',
};

export function firebaseErrorMessage(error) {
  return MESSAGES[error?.code] || error?.message || 'Authentication failed.';
}

export function googleSignInLocalUrl() {
  const url = new URL(window.location.href);
  if (url.hostname !== '127.0.0.1') return null;
  url.hostname = 'localhost';
  return url.href;
}

const idTokenOf = (cred) => cred.user.getIdToken();

export default {
  async emailRegister({ name, email, password }) {
    ensureConfigured();
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) await updateProfile(cred.user, { displayName: name });
    return idTokenOf(cred);
  },

  async emailLogin({ email, password }) {
    ensureConfigured();
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return idTokenOf(cred);
  },

  async googleLogin() {
    ensureConfigured();
    const cred = await signInWithPopup(auth, googleProvider);
    return idTokenOf(cred);
  },

  async sendPasswordReset(email) {
    ensureConfigured();
    await sendPasswordResetEmail(auth, email);
  },

  async logout() {
    if (isFirebaseConfigured && auth) {
      try { await signOut(auth); } catch { /* ignore */ }
    }
  },
};
