import React, { useState } from 'react';
import { AuthorProfile, Book, Chapter, Category, CATEGORY_NAMES } from '../types';
import { uploadImage } from '../lib/db';
import { Eye, Edit3, Trash2, Plus, ArrowLeft, Save, User, BookOpen, Key, Link, LogOut } from 'lucide-react';

interface AuthorPanelProps {
  profile: AuthorProfile;
  books: Book[];
  chaptersMap: { [bookId: string]: Chapter[] };
  onSaveProfile: (newProfile: Partial<AuthorProfile>) => void;
  onCreateBook: (bookData: any) => void;
  onUpdateBook: (id: string, updatedFields: any) => void;
  onDeleteBook: (id: string) => void;
  onCreateChapter: (bookId: string, chapterData: any) => void;
  onUpdateChapter: (bookId: string, chapterId: string, updatedFields: any) => void;
  onDeleteChapter: (bookId: string, chapterId: string) => void;
  onClose: () => void;
  isAuthenticated: boolean;
  onAuthenticate: (email: string, password: string) => Promise<boolean>;
  onLogout: () => void;
  initialAction?: { type: 'addChapter' | 'editBook' | 'editChapter', id: string, chapterId?: string } | null;
}

export const AuthorPanel: React.FC<AuthorPanelProps> = ({
  profile,
  books,
  chaptersMap,
  onSaveProfile,
  onCreateBook,
  onUpdateBook,
  onDeleteBook,
  onCreateChapter,
  onUpdateChapter,
  onDeleteChapter,
  onClose,
  isAuthenticated,
  onAuthenticate,
  onLogout,
  initialAction
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Active sub-section state: 'profile' | 'books' | 'chapters'
  const [activeTab, setActiveTab] = useState<'profile' | 'books' | 'chapters'>('profile');

  // Book edit / create state
  const [editingBookId, setEditingBookId] = useState<string | null>(null); // 'new' for creating, or book ID
  const [bookForm, setBookForm] = useState({
    title: '',
    category: 'Romance' as Category,
    description: '',
    status: 'Ongoing' as 'Ongoing' | 'Completed',
    coverUrl: '',
    featured: false
  });

  // Chapter edit / create state
  const [selectedBookId, setSelectedBookId] = useState<string>(books[0]?.id || '');
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null); // 'new' for creating, or chapter ID
  const [chapterForm, setChapterForm] = useState({
    title: '',
    content: ''
  });
  // True when this chapter edit was launched from the reader's "Edit Text" button,
  // so that saving should return to the chapter page rather than stay in the panel.
  const [returnToReaderAfterSave, setReturnToReaderAfterSave] = useState(false);

  // Profile fields state
  const [profileForm, setProfileForm] = useState({
    name: profile.name,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl,
    coverUrl: profile.coverUrl,
    quote: profile.quote,
    instagram: profile.socials?.instagram || '',
    twitter: profile.socials?.twitter || '',
    email: profile.socials?.email || ''
  });

  // The profile loads from Firestore asynchronously, so the prop arrives AFTER
  // first render. Re-sync the form whenever the profile prop changes, otherwise
  // the form keeps the initial (empty) values and a save would wipe real data.
  React.useEffect(() => {
    setProfileForm({
      name: profile.name || '',
      bio: profile.bio || '',
      avatarUrl: profile.avatarUrl || '',
      coverUrl: profile.coverUrl || '',
      quote: profile.quote || '',
      instagram: profile.socials?.instagram || '',
      twitter: profile.socials?.twitter || '',
      email: profile.socials?.email || ''
    });
  }, [profile]);

  // Default the "active manuscript" (chapter tab) to the first book once books
  // have loaded, so the chapter list isn't empty on first open.
  React.useEffect(() => {
    if (!selectedBookId && books.length > 0) {
      setSelectedBookId(books[0].id);
    }
  }, [books, selectedBookId]);

  // Apply a deep-link action (e.g. "edit this chapter") exactly ONCE, when it is
  // received. `books`/`chaptersMap` are intentionally NOT dependencies: they get
  // new references on every save-triggered refresh, and re-running this effect
  // then would re-open the editor with stale data and clobber the just-made edit.
  // These buttons only appear once data is loaded, so the closure is current.
  React.useEffect(() => {
    if (isAuthenticated && initialAction) {
      if (initialAction.type === 'addChapter') {
        setActiveTab('chapters');
        setSelectedBookId(initialAction.id);
        setChapterForm({ title: '', content: '' });
        setEditingChapterId('new');
      } else if (initialAction.type === 'editChapter') {
        setActiveTab('chapters');
        setSelectedBookId(initialAction.id);
        const chapterToEdit = (chaptersMap[initialAction.id] || []).find(
          (c) => c.id === initialAction.chapterId
        );
        if (chapterToEdit) {
          setChapterForm({ title: chapterToEdit.title, content: chapterToEdit.content });
          setEditingChapterId(chapterToEdit.id);
          setReturnToReaderAfterSave(true);
        }
      } else if (initialAction.type === 'editBook') {
        setActiveTab('books');
        const bookToEdit = books.find(b => b.id === initialAction.id);
        if (bookToEdit) {
          setBookForm({
            title: bookToEdit.title,
            category: bookToEdit.category,
            description: bookToEdit.description,
            status: bookToEdit.status,
            coverUrl: bookToEdit.coverUrl,
            featured: bookToEdit.featured ?? false
          });
          setEditingBookId(bookToEdit.id);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAction, isAuthenticated]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    const ok = await onAuthenticate(email.trim(), password);
    setAuthBusy(false);
    if (ok) {
      setPassword('');
    } else {
      setAuthError('Incorrect email or password.');
    }
  };

  /** Upload an image to Firebase Storage and pass the resulting URL to `apply`. */
  const handleImageUpload = async (file: File | undefined, apply: (url: string) => void) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      apply(url);
    } catch (err) {
      console.error('Image upload failed', err);
      alert('Image upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  // --- Profile Trigger ---
  const handleSaveProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: profileForm.name,
      bio: profileForm.bio,
      avatarUrl: profileForm.avatarUrl,
      coverUrl: profileForm.coverUrl,
      quote: profileForm.quote,
      socials: {
        instagram: profileForm.instagram,
        twitter: profileForm.twitter,
        email: profileForm.email
      }
    });
    alert("Profile configurations saved.");
  };

  // --- Book Trigger ---
  const handleOpenNewBook = () => {
    setBookForm({
      title: '',
      category: 'Romance',
      description: '',
      status: 'Ongoing',
      coverUrl: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=500',
      featured: false
    });
    setEditingBookId('new');
  };

  const handleOpenEditBook = (book: Book) => {
    setBookForm({
      title: book.title,
      category: book.category,
      description: book.description,
      status: book.status,
      coverUrl: book.coverUrl,
      featured: book.featured ?? false
    });
    setEditingBookId(book.id);
  };

  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim() || !bookForm.description.trim()) {
      alert("Please fill in the title and description.");
      return;
    }

    if (editingBookId === 'new') {
      onCreateBook({
        title: bookForm.title.trim(),
        category: bookForm.category,
        description: bookForm.description.trim(),
        status: bookForm.status,
        coverUrl: bookForm.coverUrl.trim() || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=500',
        featured: bookForm.featured
      });
    } else if (editingBookId) {
      onUpdateBook(editingBookId, {
        title: bookForm.title.trim(),
        category: bookForm.category,
        description: bookForm.description.trim(),
        status: bookForm.status,
        coverUrl: bookForm.coverUrl.trim(),
        featured: bookForm.featured
      });
    }
    setEditingBookId(null);
  };

  // --- Chapter Trigger ---
  const handleOpenNewChapter = (bookId: string) => {
    setSelectedBookId(bookId);
    setChapterForm({
      title: '',
      content: ''
    });
    setEditingChapterId('new');
    setReturnToReaderAfterSave(false); // started inside the portal — stay here on save
  };

  const handleOpenEditChapter = (bookId: string, chapter: Chapter) => {
    setSelectedBookId(bookId);
    setChapterForm({
      title: chapter.title,
      content: chapter.content
    });
    setEditingChapterId(chapter.id);
    setReturnToReaderAfterSave(false); // started inside the portal — stay here on save
  };

  const handleChapterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterForm.title.trim() || !chapterForm.content.trim()) {
      alert("Please enter a chapter title and some beautiful words.");
      return;
    }

    if (editingChapterId === 'new') {
      onCreateChapter(selectedBookId, {
        title: chapterForm.title.trim(),
        content: chapterForm.content.trim()
      });
    } else if (editingChapterId) {
      onUpdateChapter(selectedBookId, editingChapterId, {
        title: chapterForm.title.trim(),
        content: chapterForm.content.trim()
      });
    }
    setEditingChapterId(null);

    // If this edit was launched from the reader's "Edit Text" button, close the
    // panel so the user lands back on the chapter page they came from.
    if (returnToReaderAfterSave) {
      setReturnToReaderAfterSave(false);
      onClose();
    }
  };

  // Switch Active visual section
  const navClass = (tab: string) => 
    `px-4 py-2 text-xs font-mono uppercase tracking-widest border-b-2 font-bold cursor-pointer transition-colors ${
      activeTab === tab
        ? 'border-[var(--accent-border)] text-[var(--accent-text)] bg-[var(--accent-bg)]'
        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
    }`;

  // Auth gate check
  if (!isAuthenticated) {
    return (
      <div className="fade-in max-w-md mx-auto my-16 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-card)] shadow-gothic">
        <div className="text-center mb-6">
          <div className="h-12 w-12 rounded-full bg-[var(--accent-bg)] border border-[var(--accent-border)] flex items-center justify-center mx-auto mb-3">
            <Key className="h-5 w-5 text-[var(--accent-text)]" />
          </div>
          <h2 className="font-serif text-2xl font-black text-[var(--text-main)] uppercase tracking-wider">
            Author Portal
          </h2>
          <p className="text-xs font-light text-[var(--text-muted)] mt-1">
            This is your workspace. Readers read for free — no login needed. Sign in with your author account to manage your books.
          </p>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          <div>
            <label htmlFor="auth_email" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">
              Author Email
            </label>
            <input
              id="auth_email"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2 text-[var(--text-main)] font-mono text-sm focus:outline-none focus:border-[var(--accent-border)]"
            />
          </div>

          <div>
            <label htmlFor="auth_password" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">
              Password
            </label>
            <input
              id="auth_password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2 text-[var(--text-main)] font-mono text-sm focus:outline-none focus:border-[var(--accent-border)]"
            />
          </div>

          {authError && (
            <p className="text-red-400 text-center font-mono text-xs">{authError}</p>
          )}

          <div className="flex gap-2">
            <button
              id="auth-exit"
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded bg-[var(--bg-main)] hover:bg-[var(--bg-card)] text-[var(--text-muted)] font-mono text-xs uppercase tracking-wider border border-[var(--border-card)] cursor-pointer"
            >
              Exit
            </button>
            <button
              id="auth-unlock"
              type="submit"
              disabled={authBusy}
              className="flex-1 py-2 rounded bg-gradient-to-r from-rose-600 to-violet-700 text-white font-mono text-xs uppercase tracking-wider font-semibold shadow-md cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {authBusy ? 'Signing in…' : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="fade-in max-w-5xl mx-auto px-4 py-8">
      {uploading && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--accent-border)] text-[var(--accent-text)] font-mono text-xs uppercase tracking-widest shadow-lg flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
          Uploading image…
        </div>
      )}
      {/* Workspace header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[var(--border-card)] mb-8">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-3xl font-black text-[var(--text-main)] uppercase tracking-widest">
              Author Panel
            </h2>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="System Active"></span>
          </div>
          <p className="text-xs font-mono text-[var(--accent-text)]/70 uppercase tracking-wider mt-0.5">
            Personal Publishing desk for Noir Bloom
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-logout-panel"
            onClick={onLogout}
            className="px-4 py-2 rounded border border-[var(--border-card)] text-[var(--text-muted)] font-mono text-xs uppercase tracking-wider bg-[var(--bg-main)] hover:text-red-400 hover:border-red-500/40 flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
          <button
            id="btn-close-panel"
            onClick={onClose}
            className="px-4 py-2 rounded border border-[var(--accent-border)] text-[var(--accent-text)] font-mono text-xs uppercase tracking-wider bg-[var(--accent-bg)] hover:bg-[var(--accent-bg-hover)] flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Bookshelf
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-[var(--border-card)] mb-8">
        <button id="author-tab-profile" onClick={() => { setActiveTab('profile'); setEditingBookId(null); setEditingChapterId(null); }} className={navClass('profile')}>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4" />
            My Profile
          </div>
        </button>
        <button id="author-tab-books" onClick={() => { setActiveTab('books'); setEditingBookId(null); setEditingChapterId(null); }} className={navClass('books')}>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Manage Books ({books.length})
          </div>
        </button>
        <button id="author-tab-chapters" onClick={() => { setActiveTab('chapters'); setEditingBookId(null); setEditingChapterId(null); }} className={navClass('chapters')}>
          <div className="flex items-center gap-2">
            <Edit3 className="h-4 w-4" />
            Daily Chapter Quill
          </div>
        </button>
      </div>

      {/* --- TAB 1: EDIT BIO PROFILE --- */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfileSubmit} className="bg-[var(--bg-card)] p-6 rounded-xl border border-[var(--border-card)] shadow-2xl space-y-6">
          <h3 className="font-serif text-xl font-bold text-[var(--text-main)] border-b border-[var(--border-card)] pb-3 flex items-center gap-2">
            <User className="h-5 w-5 text-rose-500" />
            Aesthetic Profile Bio
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="prof_name" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">Pen Name</label>
              <input
                id="prof_name"
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>

            <div>
              <label htmlFor="prof_quote" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">Inspiring Quote / Literary Creed</label>
              <input
                id="prof_quote"
                type="text"
                value={profileForm.quote}
                onChange={(e) => setProfileForm({...profileForm, quote: e.target.value})}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)] italic"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof_bio" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">About Me Bio (Rich paragraph shown to your fans)</label>
            <textarea
              id="prof_bio"
              rows={4}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({...profileForm, bio: e.target.value})}
              className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)] leading-relaxed font-light"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="prof_avatar" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5 flex justify-between">
                <span>Avatar Artwork URL</span>
                <label className="text-[var(--accent-text)] hover:underline cursor-pointer">
                  Upload file
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setProfileForm({...profileForm, avatarUrl: url}))} />
                </label>
              </label>
              <input
                id="prof_avatar"
                type="text"
                value={profileForm.avatarUrl}
                onChange={(e) => setProfileForm({...profileForm, avatarUrl: e.target.value})}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-xs font-mono focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>

            <div>
              <label htmlFor="prof_cover" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5 flex justify-between">
                <span>Desk Cover Image URL</span>
                <label className="text-[var(--accent-text)] hover:underline cursor-pointer">
                  Upload file
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setProfileForm({...profileForm, coverUrl: url}))} />
                </label>
              </label>
              <input
                id="prof_cover"
                type="text"
                value={profileForm.coverUrl}
                onChange={(e) => setProfileForm({...profileForm, coverUrl: e.target.value})}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-xs font-mono focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>
          </div>

          <h4 className="font-serif text-sm font-semibold text-[var(--text-muted)] border-b border-[var(--border-card)] pt-4 pb-2 flex items-center gap-1.5">
            <Link className="h-4 w-4" />
            Social Presence Networks
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prof_instagram" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1">Instagram (@handle)</label>
              <input
                id="prof_instagram"
                type="text"
                value={profileForm.instagram}
                onChange={(e) => setProfileForm({...profileForm, instagram: e.target.value})}
                placeholder="noir.bloom"
                className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2 text-[var(--text-main)] text-xs focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>
            <div>
              <label htmlFor="prof_twitter" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1">Twitter (@handle)</label>
              <input
                id="prof_twitter"
                type="text"
                value={profileForm.twitter}
                onChange={(e) => setProfileForm({...profileForm, twitter: e.target.value})}
                placeholder="noir_bloom"
                className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2 text-[var(--text-main)] text-xs focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>
            <div>
              <label htmlFor="prof_email" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1">Writer Mail</label>
              <input
                id="prof_email"
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({...profileForm, email: e.target.value})}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2 text-[var(--text-main)] text-xs focus:outline-none focus:border-[var(--accent-border)]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[var(--border-card)]">
            <button
              id="btn-save-profile"
              type="submit"
              className="px-5 py-2.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-mono text-xs uppercase tracking-wider font-semibold flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Save className="h-4 w-4" />
              Store Configurations
            </button>
          </div>
        </form>
      )}

      {/* --- TAB 2: MANAGE BOOKS --- */}
      {activeTab === 'books' && (
        <div className="space-y-6">
          {editingBookId === null ? (
            <div className="bg-[var(--bg-card)] p-6 rounded-xl border border-[var(--border-card)]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--border-card)] pb-4 mb-6">
                <div>
                  <h3 className="font-serif text-xl font-bold text-slate-250">
                    My Bookshelf Manuscript
                  </h3>
                  <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">
                    Create new universes and control summaries shown to readers.
                  </p>
                </div>

                <button
                  id="btn-author-new-book"
                  onClick={handleOpenNewBook}
                  className="px-4 py-2 bg-[var(--accent-bg)] hover:bg-[var(--accent-bg-hover)] text-[var(--accent-text)] border border-[var(--accent-border)] rounded font-mono text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Create New Book
                </button>
              </div>

              {books.length === 0 ? (
                <p className="text-[var(--text-muted)] italic text-center py-8">Your bookshelf is empty! Click &lsquo;Create New Book&rsquo; to begin your first masterpiece.</p>
              ) : (
                <div className="space-y-4">
                  {books.map((book) => (
                    <div
                      key={book.id}
                      className="p-4 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-card)] hover:border-[var(--border-card)] transition flex flex-col md:flex-row gap-4 items-center justify-between"
                    >
                      <div className="flex items-center gap-4 w-full md:w-3/4">
                        <img 
                          src={book.coverUrl} 
                          alt="" 
                          referrerPolicy="no-referrer"
                          className="h-14 w-10 object-cover rounded shadow"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-serif text-base font-bold text-[var(--text-main)] truncate">{book.title}</h4>
                            <span className="text-[9px] font-mono bg-[#14132b] text-violet-400 border border-violet-500/10 px-1.5 py-0.5 rounded uppercase">
                              {book.category}
                            </span>
                            {book.featured && (
                              <span className="text-[9px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded uppercase">
                                Featured
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-muted)] line-clamp-1 italic font-light mt-0.5">&ldquo;{book.description}&rdquo;</p>
                          <div className="flex gap-4 text-[9px] font-mono text-[var(--text-muted)] mt-1">
                            <span>Reads: {book.reads.toLocaleString()}</span>
                            <span>•</span>
                            <span>Stars: {book.stars}</span>
                            <span>•</span>
                            <span>Episodes: {book.chapterCount}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 w-full md:w-auto justify-end">
                        <button
                          onClick={() => handleOpenEditBook(book)}
                          className="px-3 py-1.5 bg-[var(--bg-card)] hover:bg-slate-800 text-[var(--text-main)] border border-[var(--border-card)] rounded text-xs font-mono flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit Synopsis
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Are you absolutely sure you want to delete "${book.title}" and ALL chapters? This cannot be undone.`)) {
                              onDeleteBook(book.id);
                            }
                          }}
                          className="px-3 py-1.5 bg-red-950/20 hover:bg-red-950/40 text-red-400 border border-red-500/20 rounded text-xs font-mono flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Dispose Book
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Creating / Editing a Book Form */
            <form onSubmit={handleBookSubmit} className="bg-[var(--bg-card)] p-6 rounded-xl border border-[var(--border-card)] shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--border-card)] pb-3">
                <h3 className="font-serif text-lg font-bold text-[var(--text-main)]">
                  {editingBookId === 'new' ? 'Craft a New Manuscript' : 'Refine Book Synopsis'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingBookId(null)}
                  className="text-xs font-mono text-[var(--text-muted)] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="sm:col-span-2 space-y-4">
                  <div>
                    <label htmlFor="book_title" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">Book Title</label>
                    <input
                      id="book_title"
                      type="text"
                      value={bookForm.title}
                      onChange={(e) => setBookForm({...bookForm, title: e.target.value})}
                      placeholder="e.g., Violet Shadows Over Styria"
                      className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="book_category" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">Category Genre</label>
                      <select
                        id="book_category"
                        value={bookForm.category}
                        onChange={(e) => setBookForm({...bookForm, category: e.target.value as Category})}
                        className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)]"
                      >
                        {CATEGORY_NAMES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="book_status" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">Work Status</label>
                      <select
                        id="book_status"
                        value={bookForm.status}
                        onChange={(e) => setBookForm({...bookForm, status: e.target.value as 'Ongoing' | 'Completed'})}
                        className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)]"
                      >
                        <option value="Ongoing">Ongoing (Add daily chapters)</option>
                        <option value="Completed">Completed Novel</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={bookForm.featured}
                      onChange={(e) => setBookForm({...bookForm, featured: e.target.checked})}
                      className="h-4 w-4 accent-rose-600 cursor-pointer"
                    />
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                      Feature on home page <span className="text-[var(--accent-text)] normal-case">(only one book can be featured)</span>
                    </span>
                  </label>
                </div>

                <div>
                  <label htmlFor="book_cover" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5 flex justify-between">
                    <span>Cover Artwork URL</span>
                    <label className="text-[var(--accent-text)] hover:underline cursor-pointer">
                      Upload file
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setBookForm({...bookForm, coverUrl: url}))} />
                    </label>
                  </label>
                  <input
                    id="book_cover"
                    type="text"
                    value={bookForm.coverUrl}
                    onChange={(e) => setBookForm({...bookForm, coverUrl: e.target.value})}
                    placeholder="https://..."
                    className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2 text-[var(--text-main)] text-xs font-mono mb-4 focus:outline-none focus:border-[var(--accent-border)]"
                  />
                  {bookForm.coverUrl && (
                    <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[var(--border-card)] bg-[var(--bg-main)] w-28 mx-auto shadow-md">
                      <img 
                        src={bookForm.coverUrl} 
                        alt="Cover Preview" 
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=500';
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="book_desc" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">Plot Summary & Overview</label>
                <textarea
                  id="book_desc"
                  rows={4}
                  value={bookForm.description}
                  onChange={(e) => setBookForm({...bookForm, description: e.target.value})}
                  placeholder="Draft your book synopsis. Be luxurious, dramatic, and captivating so readers cannot look away."
                  className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)] leading-relaxed font-light"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border-card)]">
                <button
                  type="button"
                  onClick={() => setEditingBookId(null)}
                  className="px-4 py-2 bg-[var(--bg-card)] hover:bg-slate-850 text-[var(--text-muted)] font-mono text-xs rounded border border-[var(--border-card)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-book-form"
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-mono text-xs uppercase tracking-wider font-semibold rounded cursor-pointer flex items-center gap-1 shadow-md"
                >
                  <Save className="h-4 w-4" />
                  Commit Synopsis
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* --- TAB 3: DAILY CHAPTER QUILL --- */}
      {activeTab === 'chapters' && (
        <div className="space-y-6">
          {editingChapterId === null ? (
            <div className="bg-[var(--bg-card)] p-6 rounded-xl border border-[var(--border-card)]">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-[var(--border-card)] pb-4 mb-6">
                <div className="w-full sm:w-auto">
                  <h3 className="font-serif text-xl font-bold text-slate-250">
                    Sovereign Writing Quill
                  </h3>
                  <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">
                    Add new episodes or polish published chapters day by day.
                  </p>
                </div>

                {books.length > 0 && (
                  <button
                    id="author-panel-new-chapter-btn"
                    onClick={() => handleOpenNewChapter(selectedBookId)}
                    className="px-4 py-2 bg-[var(--accent-bg)] hover:bg-[var(--accent-bg-hover)] text-[var(--accent-text)] border border-[var(--accent-border)] rounded font-mono text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-md"
                  >
                    <Plus className="h-4 w-4" />
                    Write New Episode
                  </button>
                )}
              </div>

              {books.length === 0 ? (
                <p className="text-[var(--text-muted)] italic text-center py-8">Create a Book first before writing chapters!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  {/* Left select: Book list */}
                  <div className="md:col-span-4 border-r border-[var(--border-card)] pr-0 md:pr-6 space-y-2">
                    <span className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-2">Select Active Manuscript</span>
                    {books.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => setSelectedBookId(b.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-all flex items-center gap-3 cursor-pointer ${
                          selectedBookId === b.id
                            ? 'bg-[var(--accent-bg)] text-[var(--accent-text)] border-[var(--accent-border)] shadow-[0_0_10px_rgba(244,63,94,0.06)]'
                            : 'bg-black/25 text-[var(--text-muted)] border-transparent hover:bg-[var(--bg-card)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        <img 
                          src={b.coverUrl} 
                          alt="" 
                          referrerPolicy="no-referrer"
                          className="h-10 w-7 object-cover rounded"
                        />
                        <div className="min-w-0">
                          <span className="font-serif font-bold text-sm block truncate">{b.title}</span>
                          <span className="font-mono text-[9px] text-[var(--text-muted)]">{b.chapterCount} Published chapters</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Right: Chapter lists map */}
                  <div className="md:col-span-8">
                    <span className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-3">Published chapters List</span>
                    
                    {(!chaptersMap[selectedBookId] || chaptersMap[selectedBookId].length === 0) ? (
                      <div className="text-center py-12 rounded bg-black/10 border border-dashed border-slate-900">
                        <p className="text-[var(--text-muted)] text-xs italic mb-4">No published ink under this book title yet.</p>
                        <button
                          onClick={() => handleOpenNewChapter(selectedBookId)}
                          className="px-4 py-1.5 rounded border border-[var(--accent-border)] text-[var(--accent-text)] text-xs font-mono hover:bg-[var(--accent-bg-hover)] cursor-pointer"
                        >
                          Write Episode 1
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {chaptersMap[selectedBookId].map((ch) => (
                          <div
                            key={ch.id}
                            className="bg-[var(--bg-hover)] hover:bg-[var(--bg-main)]/40 border border-[var(--border-card)] rounded-lg p-3.5 flex items-center justify-between"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-serif font-black text-[var(--accent-text)] text-sm">Ch {ch.chapterNumber}:</span>
                                <h4 className="font-serif font-bold text-[var(--text-main)] text-sm">{ch.title}</h4>
                              </div>
                              <div className="flex items-center gap-3 text-[9px] font-mono text-[var(--text-muted)] mt-1">
                                <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" /> {ch.views} views</span>
                                <span>•</span>
                                <span>Spilled: {new Date(ch.createdAt).toLocaleDateString()}</span>
                                <span>•</span>
                                <span className="text-[var(--accent-text)]/70">{ch.content.split(/\s+/).length} Words written</span>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => handleOpenEditChapter(selectedBookId, ch)}
                                className="p-1 px-2.5 rounded bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-main)] text-xs font-mono hover:text-white flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                Edit Chapter
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to delete 'Chapter ${ch.chapterNumber}: ${ch.title}'? Other chapters will automatically re-index numbers.`)) {
                                    onDeleteChapter(selectedBookId, ch.id);
                                  }
                                }}
                                className="p-1 px-2.5 rounded bg-red-950/20 border border-red-500/10 text-red-400 text-xs font-mono hover:bg-red-900/10 flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Composer Writer Studio Canvas (Editing/Adding specific chapter) */
            <form onSubmit={handleChapterSubmit} className="bg-[var(--bg-card)] p-6 rounded-xl border border-[var(--border-card)] shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--border-card)] pb-3">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[var(--text-main)]">
                    {editingChapterId === 'new' ? 'Dip the Pen: Write Chapter' : 'Refine Published Ink'}
                  </h3>
                  <span className="font-mono text-[9px] text-[#f43f5e] uppercase tracking-wider">
                    Manuscript: &ldquo;{books.find(b => b.id === selectedBookId)?.title}&rdquo;
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingChapterId(null)}
                  className="text-xs font-mono text-[var(--text-muted)] hover:text-white cursor-pointer"
                >
                  Put Down Pen (Cancel)
                </button>
              </div>

              <div>
                <label htmlFor="ch_title" className="block text-[10px] font-mono uppercase tracking-widest text-[#9ca3af] mb-1.5">Chapter Title</label>
                <input
                  id="ch_title"
                  type="text"
                  value={chapterForm.title}
                  onChange={(e) => setChapterForm({...chapterForm, title: e.target.value})}
                  placeholder="e.g., Crimson Petals and Midnight Ink"
                  className="w-full bg-[var(--bg-main)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] font-serif font-bold text-lg focus:outline-none focus:border-[var(--accent-border)]"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="ch_content" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">Chapter Content / Body</label>
                  <div className="flex items-center gap-4">
                    <label className="text-[10px] uppercase font-mono text-[var(--accent-text)] hover:underline cursor-pointer flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      Insert Image
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setChapterForm((prev) => ({...prev, content: prev.content + '\n\n![Chapter Image](' + url + ')\n\n'})))} />
                    </label>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Word count estimate: {chapterForm.content.trim() ? chapterForm.content.split(/\s+/).length : 0} words
                    </span>
                  </div>
                </div>
                <textarea
                  id="ch_content"
                  rows={15}
                  value={chapterForm.content}
                  onChange={(e) => setChapterForm({...chapterForm, content: e.target.value})}
                  placeholder="The rain hung heavy over the cedar floorboards..."
                  className="w-full bg-[var(--bg-main)] border border-[#252033] rounded p-4 text-[var(--text-main)] font-serif text-base sm:text-lg leading-relaxed focus:outline-none focus:border-[var(--accent-border)] focus:ring-1 focus:ring-[var(--accent-border)] placeholder:italic placeholder:text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border-card)]">
                <button
                  type="button"
                  onClick={() => setEditingChapterId(null)}
                  className="px-4 py-2 bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-card)] rounded font-mono text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-chapter-form"
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-rose-600 to-violet-700 text-white font-mono text-xs uppercase tracking-wider font-semibold rounded cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  <Save className="h-4 w-4" />
                  Spill Chapter to Book
                </button>
              </div>
            </form>
          )}
        </div>
      )}

    </div>
  );
};
export default AuthorPanel;
