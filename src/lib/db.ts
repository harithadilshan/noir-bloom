import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  query,
  orderBy,
  increment,
  writeBatch,
} from 'firebase/firestore';
import {
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, auth, storage } from './firebase';
import { AuthorProfile, Book, Chapter, ChapterComment, Category } from '../types';

/**
 * Noir Bloom data layer - Firestore edition.
 *
 * Every reader and the single admin talk to the SAME Firestore database, so the
 * admin's edits are visible to everyone. Reads are public; writes are gated by
 * Firestore security rules (see firestore.rules). All functions are async.
 *
 * Data model:
 *   authorProfile/main
 *   books/{bookId}
 *   books/{bookId}/chapters/{chapterId}
 *   books/{bookId}/chapters/{chapterId}/comments/{commentId}
 */

const PROFILE_DOC = doc(db, 'authorProfile', 'main');

const DEFAULT_PROFILE: AuthorProfile = {
  name: 'Noir Bloom',
  bio: 'Welcome to my library of gothic tales. Edit this bio from the author panel.',
  avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400',
  coverUrl: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?auto=format&fit=crop&q=80&w=1200',
  quote: 'Writing is my way of giving form to the ghosts in the corners of my vision.',
  socials: {},
  updatedAt: new Date().toISOString(),
};

const nowIso = () => new Date().toISOString();

// --- Author Profile ---------------------------------------------------------

export async function getAuthorProfile(): Promise<AuthorProfile> {
  const snap = await getDoc(PROFILE_DOC);
  if (snap.exists()) {
    return snap.data() as AuthorProfile;
  }
  return DEFAULT_PROFILE;
}

export async function updateAuthorProfile(
  newProfile: Partial<AuthorProfile>
): Promise<void> {
  await setDoc(
    PROFILE_DOC,
    { ...newProfile, updatedAt: nowIso() },
    { merge: true }
  );
}

// --- Books ------------------------------------------------------------------

export async function getBooks(category?: Category): Promise<Book[]> {
  const snap = await getDocs(collection(db, 'books'));
  let books = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Book, 'id'>) }));
  if (category) {
    books = books.filter((b) => b.category === category);
  }
  // Newest first, for the library grid. (The home-page hero uses the manually
  // chosen `featured` book, not this order — see setFeaturedBook.)
  books.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return books;
}

/**
 * Mark a single book as the featured one shown in the home-page hero, clearing
 * the flag on every other book so at most one is ever featured. Admin only.
 */
export async function setFeaturedBook(bookId: string): Promise<void> {
  const snap = await getDocs(collection(db, 'books'));
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.update(d.ref, { featured: d.id === bookId }));
  await batch.commit();
}

export async function getBook(id: string): Promise<Book | null> {
  const snap = await getDoc(doc(db, 'books', id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Book, 'id'>) };
}

export async function createBook(
  bookData: Omit<Book, 'id' | 'reads' | 'stars' | 'chapterCount' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const docRef = await addDoc(collection(db, 'books'), {
    featured: false,
    ...bookData,
    reads: 0,
    stars: 0,
    chapterCount: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  return docRef.id;
}

export async function updateBook(
  id: string,
  updatedFields: Partial<Book>
): Promise<void> {
  await updateDoc(doc(db, 'books', id), {
    ...updatedFields,
    updatedAt: nowIso(),
  });
}

export async function deleteBook(id: string): Promise<void> {
  // Firestore does not cascade: delete chapters and their comments, then the book.
  const chapters = await getDocs(collection(db, 'books', id, 'chapters'));
  const batch = writeBatch(db);
  for (const chapterDoc of chapters.docs) {
    const comments = await getDocs(
      collection(db, 'books', id, 'chapters', chapterDoc.id, 'comments')
    );
    comments.docs.forEach((c) => batch.delete(c.ref));
    batch.delete(chapterDoc.ref);
  }
  batch.delete(doc(db, 'books', id));
  await batch.commit();
}

export async function incrementBookReads(bookId: string): Promise<void> {
  await updateDoc(doc(db, 'books', bookId), { reads: increment(1) });
}

// --- Stars (per-browser dedup in localStorage, shared counter in Firestore) --

export function isBookStarred(bookId: string): boolean {
  return localStorage.getItem(`starred_${bookId}`) === 'true';
}

export async function toggleBookStar(bookId: string): Promise<boolean> {
  const key = `starred_${bookId}`;
  const isStarred = localStorage.getItem(key) === 'true';
  if (isStarred) {
    localStorage.removeItem(key);
    await updateDoc(doc(db, 'books', bookId), { stars: increment(-1) });
    return false;
  }
  localStorage.setItem(key, 'true');
  await updateDoc(doc(db, 'books', bookId), { stars: increment(1) });
  return true;
}

// --- Chapters ---------------------------------------------------------------

export async function getChapters(bookId: string): Promise<Chapter[]> {
  const q = query(
    collection(db, 'books', bookId, 'chapters'),
    orderBy('chapterNumber', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    bookId,
    ...(d.data() as Omit<Chapter, 'id' | 'bookId'>),
  }));
}

export async function getChapter(
  bookId: string,
  chapterId: string
): Promise<Chapter | null> {
  const snap = await getDoc(doc(db, 'books', bookId, 'chapters', chapterId));
  if (!snap.exists()) return null;
  return { id: snap.id, bookId, ...(snap.data() as Omit<Chapter, 'id' | 'bookId'>) };
}

export async function createChapter(
  bookId: string,
  chapterData: Omit<Chapter, 'id' | 'bookId' | 'views' | 'chapterNumber' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const existing = await getChapters(bookId);
  const nextNum =
    existing.length > 0 ? Math.max(...existing.map((c) => c.chapterNumber)) + 1 : 1;

  const docRef = await addDoc(collection(db, 'books', bookId, 'chapters'), {
    ...chapterData,
    chapterNumber: nextNum,
    views: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });

  await updateDoc(doc(db, 'books', bookId), {
    chapterCount: existing.length + 1,
    updatedAt: nowIso(),
  });

  return docRef.id;
}

export async function updateChapter(
  bookId: string,
  chapterId: string,
  updatedFields: Partial<Chapter>
): Promise<void> {
  await updateDoc(doc(db, 'books', bookId, 'chapters', chapterId), {
    ...updatedFields,
    updatedAt: nowIso(),
  });
}

export async function deleteChapter(
  bookId: string,
  chapterId: string
): Promise<void> {
  // Delete the chapter's comments, then the chapter.
  const comments = await getDocs(
    collection(db, 'books', bookId, 'chapters', chapterId, 'comments')
  );
  const batch = writeBatch(db);
  comments.docs.forEach((c) => batch.delete(c.ref));
  batch.delete(doc(db, 'books', bookId, 'chapters', chapterId));
  await batch.commit();

  // Renumber the remaining chapters into a tight 1..n sequence.
  const remaining = await getChapters(bookId);
  const renumberBatch = writeBatch(db);
  remaining.forEach((ch, idx) => {
    if (ch.chapterNumber !== idx + 1) {
      renumberBatch.update(doc(db, 'books', bookId, 'chapters', ch.id), {
        chapterNumber: idx + 1,
      });
    }
  });
  renumberBatch.update(doc(db, 'books', bookId), {
    chapterCount: remaining.length,
    updatedAt: nowIso(),
  });
  await renumberBatch.commit();
}

export async function incrementChapterViews(
  bookId: string,
  chapterId: string
): Promise<void> {
  await updateDoc(doc(db, 'books', bookId, 'chapters', chapterId), {
    views: increment(1),
  });
}

// --- Comments ---------------------------------------------------------------

export async function getComments(
  bookId: string,
  chapterId: string
): Promise<ChapterComment[]> {
  const q = query(
    collection(db, 'books', bookId, 'chapters', chapterId, 'comments'),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<ChapterComment, 'id'>),
  }));
}

export async function addComment(
  bookId: string,
  chapterId: string,
  authorName: string,
  content: string
): Promise<void> {
  const name = authorName.trim() || 'Anonymous Reader';
  await addDoc(collection(db, 'books', bookId, 'chapters', chapterId, 'comments'), {
    chapterId,
    bookId,
    authorName: name,
    avatarSeed: name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'guest',
    content: content.trim(),
    createdAt: nowIso(),
  });
}

// --- Image upload (Firebase Storage) ----------------------------------------

export async function uploadImage(file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `uploads/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// --- Authentication ---------------------------------------------------------

/** Sign the visitor in anonymously so reader writes (comments, counters) have a uid. */
export async function ensureAnonymousAuth(): Promise<void> {
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }
}

export async function signInAdmin(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
  // Drop back to an anonymous session so the reader experience keeps working.
  await ensureAnonymousAuth();
}

export function onAuthChange(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

/** The single admin is the only non-anonymous signed-in user. */
export function isAdmin(user: User | null): boolean {
  return !!user && !user.isAnonymous;
}
