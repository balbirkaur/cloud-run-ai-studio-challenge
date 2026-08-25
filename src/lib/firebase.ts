import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  serverTimestamp,
  Firestore,
} from 'firebase/firestore';
import firebaseConfigJson from '../../firebase-applet-config.json';
import { stripUndefined } from '../utils/security';

const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
};

// Initialize Firebase App singleton
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Initialize Firestore with custom databaseId if specified
export const db: Firestore = firebaseConfigJson.firestoreDatabaseId
  ? getFirestore(app, firebaseConfigJson.firestoreDatabaseId)
  : getFirestore(app);

// Authentication Helpers
export async function loginWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.warn('Popup sign in failed, falling back to redirect if available', error);
    // In iframe or cross-origin popup blockers, provide fallback error details
    throw error;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function onAuthChanged(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ----------------------------------------------------
// Firestore User-Isolated Journal Data Layer
// ----------------------------------------------------

export interface JournalMessage {
  id: string;
  sender: 'user' | 'gemini';
  text: string;
  timestamp: string;
  modelUsed?: string;
  actionType?: 'reflection' | 'summary' | 'brainstorm' | 'chat';
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: 'Reflection' | 'Brainstorming' | 'Deep Dive' | 'Daily Journal' | 'Strategic Plan';
  tags: string[];
  summary?: string;
  keyInsights?: string[];
  actionItems?: string[];
  conversation: JournalMessage[];
  createdAt: string;
  updatedAt: string;
  modelLadderUsed?: string;
}

/**
 * Creates a new user-isolated Journal Entry in Firestore.
 * Strips all undefined properties prior to write.
 */
export async function createJournalEntry(
  userId: string,
  entryData: Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!userId) throw new Error('User must be authenticated to create an entry.');

  const entriesRef = collection(db, 'users', userId, 'entries');
  const now = new Date().toISOString();

  const payload = stripUndefined({
    userId,
    title: entryData.title || 'Untitled Reflection',
    content: entryData.content || '',
    category: entryData.category || 'Reflection',
    tags: entryData.tags || [],
    summary: entryData.summary || '',
    keyInsights: entryData.keyInsights || [],
    actionItems: entryData.actionItems || [],
    conversation: entryData.conversation || [],
    createdAt: now,
    updatedAt: now,
    modelLadderUsed: entryData.modelLadderUsed || 'gemini-3.6-flash',
  });

  const docRef = await addDoc(entriesRef, payload);
  return docRef.id;
}

/**
 * Updates an existing user-isolated Journal Entry in Firestore.
 */
export async function updateJournalEntry(
  userId: string,
  entryId: string,
  updates: Partial<JournalEntry>
): Promise<void> {
  if (!userId) throw new Error('User must be authenticated.');
  const entryDoc = doc(db, 'users', userId, 'entries', entryId);

  const cleanUpdates = stripUndefined({
    ...updates,
    updatedAt: new Date().toISOString(),
  });

  await updateDoc(entryDoc, cleanUpdates);
}

/**
 * Deletes a journal entry belonging to the user.
 */
export async function deleteJournalEntry(userId: string, entryId: string): Promise<void> {
  if (!userId) throw new Error('User must be authenticated.');
  const entryDoc = doc(db, 'users', userId, 'entries', entryId);
  await deleteDoc(entryDoc);
}

/**
 * Subscribes to real-time updates for a user's isolated journal entries.
 */
export function subscribeToUserEntries(
  userId: string,
  onUpdate: (entries: JournalEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!userId) {
    onUpdate([]);
    return () => {};
  }

  const entriesRef = collection(db, 'users', userId, 'entries');
  const q = query(entriesRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: JournalEntry[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<JournalEntry, 'id'>),
      }));
      onUpdate(items);
    },
    (error) => {
      console.error('Firestore listener error:', error);
      if (onError) onError(error);
    }
  );
}
