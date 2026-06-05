import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import * as db from './lib/db';
import { Book, Chapter, AuthorProfile, ChapterComment, tabToCategory } from './types';
import type { User } from 'firebase/auth';
import Header from './components/Header';
import Hero from './components/Hero';
import BookCard from './components/BookCard';
import BookDetail from './components/BookDetail';
import ChapterReader from './components/ChapterReader';
import AuthorPanel from './components/AuthorPanel';
import { Mail, Instagram, Twitter, Flame, Star, BookOpen, Feather } from 'lucide-react';
import { SpeedInsights } from '@vercel/speed-insights/react';

export default function App() {
  // Navigation & Tab States
  const [currentTab, setTab] = useState<string>('discover');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);

  // Author Workspace visibility
  const [authorAction, setAuthorAction] = useState<{ type: 'addChapter' | 'editBook' | 'editChapter'; id: string; chapterId?: string } | null>(null);
  const [isAuthorWorkspaceOpen, setIsAuthorWorkspaceOpen] = useState<boolean>(false);

  // Auth state (Firebase). Admin = signed in and not anonymous.
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const isAuthenticated = db.isAdmin(currentUser);

  // Data loaded from Firestore
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [authorProfile, setAuthorProfile] = useState<AuthorProfile | null>(null);
  const [chaptersMap, setChaptersMap] = useState<{ [bookId: string]: Chapter[] }>({});
  const [chaptersForSelectedBook, setChaptersForSelectedBook] = useState<Chapter[]>([]);
  const [currentSelectedBook, setCurrentSelectedBook] = useState<Book | null>(null);
  const [currentActiveChapter, setCurrentActiveChapter] = useState<Chapter | null>(null);
  const [activeChapterComments, setActiveChapterComments] = useState<ChapterComment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Bump to force a reload of data after a write.
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const triggerDbRefresh = useCallback(() => setRefreshTrigger((n) => n + 1), []);

  // --- Auth bootstrap: anonymous session for readers, listen for admin login ---
  useEffect(() => {
    db.ensureAnonymousAuth().catch((e) => console.error('Anonymous auth failed', e));
    const unsub = db.onAuthChange((user) => setCurrentUser(user));
    return unsub;
  }, []);

  // --- Restore navigation from the URL on mount (so refresh keeps your place) ---
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab) setTab(tab);
      if (params.get('admin') === 'true') setIsAuthorWorkspaceOpen(true);
      const bookId = params.get('book');
      if (bookId) setSelectedBookId(bookId);
      const chapterId = params.get('chapter');
      if (chapterId) setActiveChapterId(chapterId);
    } catch (e) {
      console.warn('Failed to parse URL query parameters', e);
    }
  }, []);

  // --- Mirror the current view into the URL so a refresh restores it ---
  const isFirstRender = useRef(true);
  useEffect(() => {
    // Skip the first run: the mount effect above is still reading the URL.
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const params = new URLSearchParams();
    if (currentTab && currentTab !== 'discover') params.set('tab', currentTab);
    if (isAuthorWorkspaceOpen) params.set('admin', 'true');
    if (selectedBookId) params.set('book', selectedBookId);
    if (activeChapterId) params.set('chapter', activeChapterId);
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }, [currentTab, isAuthorWorkspaceOpen, selectedBookId, activeChapterId]);

  // --- Load all books, profile, and chapter map ---
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [books, profile] = await Promise.all([db.getBooks(), db.getAuthorProfile()]);
        if (cancelled) return;
        setAllBooks(books);
        setAuthorProfile(profile);

        const entries = await Promise.all(
          books.map(async (b) => [b.id, await db.getChapters(b.id)] as const)
        );
        if (cancelled) return;
        setChaptersMap(Object.fromEntries(entries));
      } catch (e) {
        console.error('Failed to load library', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshTrigger]);

  // --- Load the selected book + its chapters ---
  useEffect(() => {
    let cancelled = false;
    if (!selectedBookId) {
      setCurrentSelectedBook(null);
      setChaptersForSelectedBook([]);
      return;
    }
    (async () => {
      const [book, chapters] = await Promise.all([
        db.getBook(selectedBookId),
        db.getChapters(selectedBookId),
      ]);
      if (cancelled) return;
      setCurrentSelectedBook(book);
      setChaptersForSelectedBook(chapters);
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedBookId, refreshTrigger]);

  // --- Load the active chapter + its comments ---
  useEffect(() => {
    let cancelled = false;
    if (!selectedBookId || !activeChapterId) {
      setCurrentActiveChapter(null);
      setActiveChapterComments([]);
      return;
    }
    (async () => {
      const [chapter, comments] = await Promise.all([
        db.getChapter(selectedBookId, activeChapterId),
        db.getComments(selectedBookId, activeChapterId),
      ]);
      if (cancelled) return;
      setCurrentActiveChapter(chapter);
      setActiveChapterComments(comments);
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedBookId, activeChapterId, refreshTrigger]);

  // Books shown in the grid, filtered by the active category tab.
  const books = useMemo(() => {
    const cat = tabToCategory(currentTab);
    return cat ? allBooks.filter((b) => b.category === cat) : allBooks;
  }, [allBooks, currentTab]);

  const allBooksTotalReads = allBooks.reduce((sum, b) => sum + (b.reads || 0), 0);
  const allBooksTotalStars = allBooks.reduce((sum, b) => sum + (b.stars || 0), 0);

  // The home-page hero shows the book the author manually marked as featured.
  const featuredBook = allBooks.find((b) => b.featured) ?? null;

  // --- Reader handlers ---
  const handleSelectBook = async (bookId: string) => {
    setSelectedBookId(bookId);
    setActiveChapterId(null);
    try {
      await db.incrementBookReads(bookId);
      triggerDbRefresh();
    } catch (e) {
      console.error('Failed to record read', e);
    }
  };

  const handleSelectChapter = async (chapterId: string) => {
    setActiveChapterId(chapterId);
    if (selectedBookId) {
      try {
        await db.incrementChapterViews(selectedBookId, chapterId);
        triggerDbRefresh();
      } catch (e) {
        console.error('Failed to record view', e);
      }
    }
  };

  const handleToggleStar = async (bookId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await db.toggleBookStar(bookId);
      triggerDbRefresh();
    } catch (err) {
      console.error('Failed to toggle star', err);
    }
  };

  const handleAddComment = async (reviewerName: string, content: string) => {
    if (activeChapterId && selectedBookId) {
      try {
        await db.addComment(selectedBookId, activeChapterId, reviewerName, content);
        triggerDbRefresh();
      } catch (e) {
        console.error('Failed to add comment', e);
      }
    }
  };

  // --- Admin auth handlers ---
  const handleAuthenticate = async (email: string, password: string): Promise<boolean> => {
    try {
      await db.signInAdmin(email, password);
      return true;
    } catch (e) {
      console.warn('Admin sign-in failed', e);
      return false;
    }
  };

  const handleLogout = async () => {
    await db.signOutAdmin();
    setIsAuthorWorkspaceOpen(false);
  };

  // --- Admin content handlers ---
  const handleSaveProfile = async (newProfile: Partial<AuthorProfile>) => {
    await db.updateAuthorProfile(newProfile);
    triggerDbRefresh();
  };

  const handleCreateBook = async (bookData: any) => {
    const newId = await db.createBook(bookData);
    if (bookData.featured) await db.setFeaturedBook(newId);
    triggerDbRefresh();
  };

  const handleUpdateBook = async (id: string, updatedFields: any) => {
    await db.updateBook(id, updatedFields);
    // Marking a book featured clears the flag on all others (one at a time).
    if (updatedFields.featured) await db.setFeaturedBook(id);
    triggerDbRefresh();
  };

  const handleDeleteBook = async (id: string) => {
    await db.deleteBook(id);
    setSelectedBookId(null);
    setActiveChapterId(null);
    triggerDbRefresh();
  };

  const handleCreateChapter = async (bookId: string, chapterData: any) => {
    await db.createChapter(bookId, chapterData);
    triggerDbRefresh();
  };

  const handleUpdateChapter = async (bookId: string, chapterId: string, updatedFields: any) => {
    await db.updateChapter(bookId, chapterId, updatedFields);
    triggerDbRefresh();
  };

  const handleDeleteChapter = async (bookId: string, chapterId: string) => {
    await db.deleteChapter(bookId, chapterId);
    setActiveChapterId(null);
    triggerDbRefresh();
  };

  const profile = authorProfile ?? {
    name: 'Noir Bloom',
    bio: '',
    avatarUrl: '',
    coverUrl: '',
    quote: '',
    socials: {},
    updatedAt: new Date().toISOString(),
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-main)] flex flex-col justify-between transition-colors duration-300">
      <SpeedInsights />

      <Header
        currentTab={currentTab}
        setTab={(tabName) => {
          setTab(tabName);
          setIsAuthorWorkspaceOpen(false);
        }}
        setSelectedBookId={setSelectedBookId}
        isAdmin={isAuthenticated}
        onOpenAdmin={() => setIsAuthorWorkspaceOpen(true)}
      />

      <main className="flex-grow px-4 sm:px-6 py-6 sm:py-8 max-w-7xl mx-auto w-full">

        {/* --- SECTION A: ADMIN OVERVIEW PANEL --- */}
        {isAuthorWorkspaceOpen ? (
          <AuthorPanel
            profile={profile}
            books={allBooks}
            chaptersMap={chaptersMap}
            initialAction={authorAction}
            onSaveProfile={handleSaveProfile}
            onCreateBook={handleCreateBook}
            onUpdateBook={handleUpdateBook}
            onDeleteBook={handleDeleteBook}
            onCreateChapter={handleCreateChapter}
            onUpdateChapter={handleUpdateChapter}
            onDeleteChapter={handleDeleteChapter}
            onClose={() => {
              setIsAuthorWorkspaceOpen(false);
              setAuthorAction(null);
            }}
            isAuthenticated={isAuthenticated}
            onAuthenticate={handleAuthenticate}
            onLogout={handleLogout}
          />
        ) : loading ? (
          <div className="py-32 text-center">
            <Feather className="h-8 w-8 text-rose-500 mx-auto mb-4 animate-pulse" />
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
              Unfurling the manuscripts…
            </p>
          </div>
        ) : (
          /* --- SECTION B: PUBLIC READER VIEW OR PORTFOLIO --- */
          <>
            {/* 1. Chapter Reader UI */}
            {selectedBookId && activeChapterId && currentActiveChapter && currentSelectedBook ? (
              <ChapterReader
                chapter={currentActiveChapter}
                book={currentSelectedBook}
                allChaptersInBook={chaptersForSelectedBook}
                comments={activeChapterComments}
                isStarredInBook={db.isBookStarred(currentSelectedBook.id)}
                onGoBackToBook={() => setActiveChapterId(null)}
                onSelectChapter={handleSelectChapter}
                onToggleStarBook={() => handleToggleStar(currentSelectedBook.id)}
                onAddComment={handleAddComment}
                isAdmin={isAuthenticated}
                onEditChapter={() => {
                  setAuthorAction({ type: 'editChapter', id: currentSelectedBook.id, chapterId: currentActiveChapter.id });
                  setIsAuthorWorkspaceOpen(true);
                }}
                onDeleteChapter={() => {
                  handleDeleteChapter(currentSelectedBook.id, currentActiveChapter.id);
                }}
              />
            ) :

            /* 2. Book Detail UI */
            selectedBookId && currentSelectedBook ? (
              <BookDetail
                book={currentSelectedBook}
                chapters={chaptersForSelectedBook}
                isStarred={db.isBookStarred(currentSelectedBook.id)}
                onGoBack={() => setSelectedBookId(null)}
                onSelectChapter={handleSelectChapter}
                onToggleStar={() => handleToggleStar(currentSelectedBook.id)}
                isAdmin={isAuthenticated}
                onEditBook={() => {
                  setAuthorAction({ type: 'editBook', id: currentSelectedBook.id });
                  setIsAuthorWorkspaceOpen(true);
                }}
                onDeleteBook={() => {
                  handleDeleteBook(currentSelectedBook.id);
                }}
                onAddChapter={() => {
                  setAuthorAction({ type: 'addChapter', id: currentSelectedBook.id });
                  setIsAuthorWorkspaceOpen(true);
                }}
              />
            ) :

            /* 3. About Author Tab View */
            currentTab === 'about-author' ? (
              <div className="fade-in max-w-4xl mx-auto">
                <div className="relative mb-8 md:mb-12">
                  <div className="h-72 sm:h-80 w-full rounded-2xl overflow-hidden relative border border-[var(--border-card)] shadow-2xl">
                    <img
                      src={profile.coverUrl}
                      alt="Desk Cover"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover brightness-[45%] contrast-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

                    <div className="absolute bottom-6 sm:bottom-8 left-6 sm:left-8 flex items-end gap-4 md:gap-5 z-10 w-[calc(100%-3rem)] sm:w-[calc(100%-4rem)]">
                      <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full overflow-hidden border-2 border-[var(--accent-text)] shadow-[0_0_20px_rgba(0,0,0,0.5)] bg-[var(--bg-card)] shrink-0">
                        <img
                          src={profile.avatarUrl}
                          alt={profile.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="mb-2 w-full">
                        <h2 className="font-serif text-2xl sm:text-3xl font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-wide">
                          {profile.name}
                        </h2>
                        <p className="font-mono text-[9px] uppercase tracking-widest text-[#fecdd3] font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] mt-1 brightness-125">
                          Sole Publisher &amp; Chronicler
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-16 px-4">

                  <div className="lg:col-span-5 space-y-6">

                    <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] shadow-lg">
                      <h4 className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] mb-4 pb-1.5 border-b border-[var(--border-card)]">
                        Total Portfolio Footprints
                      </h4>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div>
                          <BookOpen className="h-4 w-4 text-[var(--accent-text)] mx-auto mb-1" />
                          <span className="block font-serif text-lg font-black text-[var(--text-main)]">{allBooks.length}</span>
                          <span className="text-[8px] font-mono uppercase text-[var(--text-muted)]">Books</span>
                        </div>
                        <div>
                          <Flame className="h-4 w-4 text-orange-500 mx-auto mb-1" />
                          <span className="block font-serif text-lg font-black text-[var(--text-main)]">{allBooksTotalReads.toLocaleString()}</span>
                          <span className="text-[8px] font-mono uppercase text-[var(--text-muted)]">Reads</span>
                        </div>
                        <div>
                          <Star className="h-4 w-4 text-amber-400 mx-auto mb-1" />
                          <span className="block font-serif text-lg font-black text-[var(--text-main)]">{allBooksTotalStars}</span>
                          <span className="text-[8px] font-mono uppercase text-[var(--text-muted)]">Stars</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 rounded-xl bg-gradient-to-tr from-[var(--bg-card)] to-[var(--bg-main)] border border-[var(--accent-border)] italic font-serif leading-relaxed text-[var(--text-main)] font-light text-sm relative">
                      <div className="absolute top-3 left-4 text-4xl text-[var(--accent-text)] opacity-20 font-serif leading-none select-none">&ldquo;</div>
                      <p className="relative z-10 px-2">
                        {profile.quote}
                      </p>
                    </div>

                    <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] space-y-3.5">
                      <h4 className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] pb-2 border-b border-[var(--border-card)]">
                        The Reader&apos;s Postbox
                      </h4>

                      {profile.socials?.instagram && (
                        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                          <Instagram className="h-4 w-4 text-[var(--accent-text)] opacity-80" />
                          <div>
                            <span className="block text-[8px] font-mono text-[var(--text-muted)] uppercase">Instagram Link</span>
                            <a href={`https://instagram.com/${profile.socials.instagram}`} target="_blank" rel="noopener noreferrer" className="font-mono">
                              @{profile.socials.instagram}
                            </a>
                          </div>
                        </div>
                      )}

                      {profile.socials?.twitter && (
                        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] hover:text-[var(--accent-text-violet)] transition-colors">
                          <Twitter className="h-4 w-4 text-[var(--accent-text-violet)] opacity-85" />
                          <div>
                            <span className="block text-[8px] font-mono text-[var(--text-muted)] uppercase">Twitter Feed</span>
                            <a href={`https://twitter.com/${profile.socials.twitter}`} target="_blank" rel="noopener noreferrer" className="font-mono">
                              @{profile.socials.twitter}
                            </a>
                          </div>
                        </div>
                      )}

                      {profile.socials?.email && (
                        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] hover:text-blue-400 transition-colors">
                          <Mail className="h-4 w-4 text-blue-400/80" />
                          <div>
                            <span className="block text-[8px] font-mono text-[var(--text-muted)] uppercase">Send fan Mail / Feedback</span>
                            <a href={`mailto:${profile.socials.email}`} className="font-mono break-all">
                              {profile.socials.email}
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-8">
                    <div>
                      <h3 className="font-serif text-2xl font-bold text-[var(--text-main)] flex items-center gap-2 mb-4">
                        <Feather className="h-5 w-5 text-rose-400" />
                        About Noir Bloom
                      </h3>
                      <div className="p-1.5 bg-rose-500/10 border-l-2 border-rose-500 font-mono text-[9px] uppercase tracking-widest text-rose-400 w-fit mb-4 px-3 rounded-r">
                        Established 2026
                      </div>
                      <p className="text-[var(--text-main)] font-sans font-light leading-relaxed text-sm whitespace-pre-line">
                        {profile.bio}
                      </p>
                    </div>

                    <div className="border-t border-[var(--border-card)] pt-6">
                      <h4 className="font-serif text-lg font-bold text-[var(--text-main)] mb-4">
                        My Published Manuscripts
                      </h4>
                      <div className="space-y-3">
                        {allBooks.map((mb) => (
                          <div
                            key={mb.id}
                            onClick={() => handleSelectBook(mb.id)}
                            className="p-3 bg-[var(--bg-main)] border border-[var(--border-card)] hover:border-[var(--accent-border)] rounded-lg flex items-center justify-between transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-3">
                              <img src={mb.coverUrl} alt="" className="h-10 w-7 object-cover rounded" />
                              <div>
                                <span className="font-serif font-bold text-[var(--text-main)] block text-sm group-hover:text-rose-400 transition-colors">{mb.title}</span>
                                <span className="font-mono text-[9px] text-[var(--text-muted)] uppercase">{mb.category} • {mb.chapterCount} chapters</span>
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-[var(--text-muted)] group-hover:text-rose-400">Read Portfolio &rarr;</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            ) :

            /* 4. Active Bookshelf (Category Filtered / Discover Main) */
            <>
              {currentTab === 'discover' && (
                <Hero
                  featuredBook={featuredBook}
                  onSelectBook={handleSelectBook}
                  setTab={setTab}
                />
              )}

              <div className="border-b border-[var(--border-card)] pb-4 mb-8" id="books-grid">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-2xl font-extrabold text-[var(--text-main)] tracking-wide uppercase">
                      {currentTab === 'discover' ? 'Author Manuscripts' : (tabToCategory(currentTab) ?? '')}
                    </h3>
                    <p className="text-[10px] font-mono text-rose-400/80 uppercase tracking-widest mt-0.5">
                      Noir Bloom Self-Publishing Library
                    </p>
                  </div>

                  <div className="font-mono text-xs text-[var(--text-muted)]">
                    Showing <span className="text-rose-400">{books.length}</span> works
                  </div>
                </div>
              </div>

              {books.length === 0 ? (
                <div className="p-16 rounded-2xl border border-dashed border-[var(--border-card)] text-center max-w-lg mx-auto my-12">
                  <p className="text-[var(--text-muted)] italic mb-4">The quill has not written any tales under this category yet.</p>
                  <button
                    onClick={() => setTab('discover')}
                    className="px-4 py-2 border border-[var(--accent-border)] font-mono text-xs text-[var(--accent-text)] uppercase tracking-widest rounded bg-[var(--accent-bg)] hover:bg-[var(--accent-bg-hover)]"
                  >
                    View All Works
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
                  {books.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      onSelect={handleSelectBook}
                      isStarred={db.isBookStarred(book.id)}
                      onToggleStar={handleToggleStar}
                    />
                  ))}
                </div>
              )}
            </>
            }
          </>
        )}

      </main>

      <footer className="bg-[var(--bg-card)] border-t border-[var(--border-card)] py-8 px-4 mt-16 text-center transition-colors duration-300">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <Feather className="h-4 w-4 text-rose-500" />
            <span className="font-serif text-sm font-bold tracking-wider text-[var(--text-main)]">
              Noir Bloom © 2026
            </span>
          </div>

          <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest leading-relaxed max-w-md text-center sm:text-right">
            Gothic romances, dark mysteries &amp; horror. Daily updates direct from the author. Always free, always open.
          </p>
        </div>
      </footer>

    </div>
  );
}
