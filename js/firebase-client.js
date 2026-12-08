import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail, signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, setDoc, addDoc, updateDoc,
  query, orderBy, limit, onSnapshot, getDocs, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

let app;
let auth;
let db;

export function firebaseReady() {
  return isFirebaseConfigured();
}

export function initialiseFirebase() {
  if (!firebaseReady()) return false;
  if (!app) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
  return true;
}

function services() {
  if (!initialiseFirebase()) throw new Error('Firebase is not configured yet. Complete SETUP-FIREBASE.md first.');
  return { auth, db };
}

export const watchAuth = (callback, onError) => onAuthStateChanged(services().auth, callback, onError);
export const signIn = (email, password) => signInWithEmailAndPassword(services().auth, email, password);
export const signUp = (email, password) => createUserWithEmailAndPassword(services().auth, email, password);
export const resetPassword = (email) => sendPasswordResetEmail(services().auth, email);
export const signOutCurrentUser = () => signOut(services().auth);

export async function getStudentProfile(uid) {
  const { db } = services();
  const snapshot = await getDoc(doc(db, 'users', uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function saveStudentProfile(uid, profile) {
  const { auth, db } = services();
  const profileRef = doc(db, 'users', uid);
  const existing = await getDoc(profileRef);
  const values = {
    fullName: profile.fullName,
    division: profile.division,
    rollNumber: profile.rollNumber,
    studentId: profile.studentId,
    email: auth.currentUser.email,
    updatedAt: serverTimestamp()
  };
  if (!existing.exists()) values.createdAt = serverTimestamp();
  await setDoc(profileRef, values, { merge: true });
  return { ...values, email: auth.currentUser.email };
}

export function watchReports(onData, onError) {
  const { db } = services();
  const reportsQuery = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(250));
  return onSnapshot(reportsQuery, (snapshot) => {
    const records = snapshot.docs.map((record) => {
      const data = record.data();
      return {
        id: record.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : (data.createdAt || new Date().toISOString()),
        returnedAt: data.returnedAt?.toDate ? data.returnedAt.toDate().toISOString() : data.returnedAt || null
      };
    });
    onData(records);
  }, onError);
}

export async function publishReport(report) {
  const { auth, db } = services();
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in again to publish a report.');
  const ref = await addDoc(collection(db, 'reports'), {
    title: report.title,
    type: report.type,
    category: report.category,
    description: report.description,
    location: report.location,
    date: report.date,
    color: report.color,
    brand: report.brand,
    status: 'open',
    reporter: report.reporter,
    initials: report.initials,
    ownerId: user.uid,
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateReport(reportId, updates) {
  const { db } = services();
  const safeUpdates = { ...updates, updatedAt: serverTimestamp() };
  if (safeUpdates.returnedAt === 'SERVER_TIMESTAMP') safeUpdates.returnedAt = serverTimestamp();
  await updateDoc(doc(db, 'reports', reportId), safeUpdates);
}

export async function submitClaim(reportId, name, proof) {
  const { auth, db } = services();
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in again to send a claim request.');
  await addDoc(collection(db, 'reports', reportId, 'claims'), {
    requesterId: user.uid,
    requesterName: name,
    proof,
    status: 'pending',
    createdAt: serverTimestamp()
  });
}

export async function getClaims(reportId) {
  const { db } = services();
  const snapshot = await getDocs(collection(db, 'reports', reportId, 'claims'));
  return snapshot.docs.map((record) => {
    const data = record.data();
    return {
      id: record.id,
      ...data,
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || ''
    };
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function reviewClaim(reportId, claimId, status) {
  const { db } = services();
  await updateDoc(doc(db, 'reports', reportId, 'claims', claimId), {
    status,
    reviewedAt: serverTimestamp()
  });
}
