import React, { useState } from 'react';
import { Book, Chapter, getCategoryStyle } from '../types';
import { ArrowLeft, BookOpen, Star, Calendar, MessageSquare, Play, Trash2, Edit3, Plus, Share2, Check } from 'lucide-react';

interface BookDetailProps {
  book: Book;
  chapters: Chapter[];
  isStarred: boolean;
  onGoBack: () => void;
  onSelectChapter: (chapterId: string) => void;
  onToggleStar: () => void;
  isAdmin: boolean;
  onEditBook: () => void;
  onDeleteBook: () => void;
  onAddChapter: () => void;
}

export const BookDetail: React.FC<BookDetailProps> = ({
  book,
  chapters,
  isStarred,
  onGoBack,
  onSelectChapter,
  onToggleStar,
  isAdmin,
  onEditBook,
  onDeleteBook,
  onAddChapter
}) => {
  const [copied, setCopied] = useState(false);

  const handleShare = () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}?book=${book.id}`;
      navigator.clipboard.writeText(shareUrl).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch((err) => {
        console.error('Failed to copy link via Clipboard API: ', err);
      });
    } catch (e) {
      console.error('Sharing failed: ', e);
    }
  };

  const formattedDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="fade-in max-w-4xl mx-auto px-4 py-8">
      {/* Back button */}
      <button
        id="book-detail-back"
        onClick={onGoBack}
        className="group mb-8 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--text-muted)] hover:text-rose-400 transition-colors duration-200 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
        Back to Library
      </button>

      {/* Book Summary Card */}
      <div className="relative rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 sm:p-8 overflow-hidden shadow-gothic mb-12">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--accent-text)] opacity-10 blur-3xl rounded-full pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[var(--accent-text-violet)] opacity-10 blur-3xl rounded-full pointer-events-none"></div>

        <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start relative z-10">
          
          {/* Cover image */}
          <div className="w-3/5 sm:w-1/2 md:w-1/3 aspect-[3/4.2] rounded-xl overflow-hidden shadow-2xl border border-[var(--border-card)] shrink-0 mx-auto md:mx-0">
            <img 
              src={book.coverUrl} 
              alt={book.title} 
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Book Info Metadata */}
          <div className="flex-1 flex flex-col justify-between h-full w-full">
            <div className="text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-3">
                <span className={`px-3 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-semibold ${getCategoryStyle(book.category).badge}`}>
                  {book.category}
                </span>
                
                <span className={`px-2 py-0.5 rounded text-[8px] font-mono tracking-widest uppercase flex items-center gap-1 bg-[var(--bg-card)]/85 border ${
                  book.status === 'Completed' ? 'text-emerald-400 border-emerald-500/20' : 'text-amber-400 border-amber-500/20'
                }`}>
                  <span className={`h-1 w-1 rounded-full ${book.status === 'Completed' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`}></span>
                  {book.status}
                </span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-[var(--text-main)] tracking-wide mb-4">
                {book.title}
              </h2>

              <p className="text-[var(--text-main)] text-sm leading-relaxed font-sans font-light mb-6">
                {book.description}
              </p>
            </div>

            {/* Quick action block */}
            <div className="border-t border-[var(--border-card)] pt-5 md:pt-6 flex flex-col md:flex-row items-center md:justify-between gap-6 md:gap-4 w-full text-center md:text-left">
              
              {/* Readers counters */}
              <div className="flex justify-center md:justify-start gap-4 sm:gap-6 text-xs font-mono text-[var(--text-muted)] w-full md:w-auto">
                <div>
                  <span className="block text-[var(--text-muted)] text-[9px] uppercase tracking-wider">Reads</span>
                  <span className="text-[var(--text-main)] font-semibold text-sm">{book.reads.toLocaleString()}</span>
                </div>
                <div>
                  <span className="block text-[var(--text-muted)] text-[9px] uppercase tracking-wider">Recs</span>
                  <span className="text-[var(--text-main)] font-semibold text-sm">{book.stars}</span>
                </div>
                <div>
                  <span className="block text-[var(--text-muted)] text-[9px] uppercase tracking-wider">Updated</span>
                  <span className="text-[var(--text-main)] text-sm font-light">{formattedDate(book.updatedAt)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap justify-center md:justify-end items-center gap-2 w-full md:w-auto">
                <button
                  id="star-book-btn"
                  onClick={onToggleStar}
                  className={`p-2.5 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono transition-all duration-300 cursor-pointer ${
                    isStarred 
                      ? 'bg-amber-950/20 text-amber-400 border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.1)]' 
                      : 'bg-transparent text-[var(--text-muted)] border-[var(--border-card)] hover:text-amber-400 hover:border-amber-400/30'
                  }`}
                  title={isStarred ? "Unlike story" : "Recommend story to others"}
                >
                  <Star className={`h-4 w-4 ${isStarred ? 'fill-amber-400' : ''}`} />
                  <span>{isStarred ? 'Recommended' : 'Recommend'}</span>
                </button>

                <button
                  id="share-book-btn"
                  onClick={handleShare}
                  className={`p-2.5 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono transition-all duration-300 cursor-pointer ${
                    copied 
                      ? 'bg-emerald-950/20 text-emerald-400 border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.1)]' 
                      : 'bg-transparent text-[var(--text-muted)] border-[var(--border-card)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)]'
                  }`}
                  title="Copy a deep link to this book"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" />
                      <span>Share</span>
                    </>
                  )}
                </button>

                {chapters.length > 0 && (
                  <button
                    id="read-book-first-chapter-btn"
                    onClick={() => onSelectChapter(chapters[0].id)}
                    className="px-5 py-2.5 rounded-lg font-mono text-xs uppercase tracking-wider bg-gradient-to-r from-rose-600 to-violet-700 text-white font-semibold transition-all duration-300 hover:brightness-110 shadow-[0_4px_12px_rgba(244,63,94,0.25)] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-white" />
                    Read Episode 1
                  </button>
                )}
              </div>

            </div>

            {/* Author Administrative Controls */}
            {isAdmin && (
              <div className="mt-6 border-t border-[var(--border-card)] pt-4 flex flex-col md:flex-row gap-3 items-center justify-between bg-[var(--accent-bg)]/20 p-3 rounded-lg border border-[var(--accent-border)]">
                <span className="font-mono text-[10px] text-[var(--accent-text)] tracking-wider uppercase text-center md:text-left">
                  Author Workspace controls
                </span>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    id="author-add-chapter-btn"
                    onClick={onAddChapter}
                    className="bg-[var(--accent-bg)] hover:bg-[var(--accent-bg-hover)] text-[var(--accent-text)] border border-[var(--accent-border)] px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Chapter
                  </button>
                  <button
                    id="author-edit-book-btn"
                    onClick={onEditBook}
                    className="bg-[var(--accent-bg-blue)] hover:bg-[var(--accent-bg-blue-hover)] text-[var(--accent-text-blue)] border border-[var(--accent-border-blue)] px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Info
                  </button>
                  <button
                    id="author-delete-book-btn"
                    onClick={() => {
                      if (window.confirm("Are you absolutely sure you want to delete this book, including all of its published chapters? This action cannot be undone.")) {
                        onDeleteBook();
                      }
                    }}
                    className="bg-[var(--accent-bg-red)] hover:bg-[var(--accent-bg-red-hover)] text-[var(--accent-text-red)] border border-[var(--accent-border-red)] px-2.5 py-1 rounded text-[11px] font-mono flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>

      {/* Chapters Directory */}
      <div>
        <h3 className="font-serif text-2xl font-bold text-[var(--text-main)] tracking-wide mb-6 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-rose-500" />
          Published Episodes
          <span className="font-mono text-xs font-normal text-[var(--text-muted)]">
            ({chapters.length})
          </span>
        </h3>

        {chapters.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-card)] p-10 text-center">
            <p className="text-[var(--text-muted)] italic text-sm mb-4">No ink has dried on these pages yet. Check back very soon or click &lsquo;Add Chapter&rsquo; if you are the author.</p>
            {isAdmin && (
              <button
                onClick={onAddChapter}
                className="px-4 py-2 bg-[var(--accent-bg)] text-[var(--accent-text)] border border-[var(--accent-border)] rounded text-xs font-mono uppercase tracking-wider hover:bg-[var(--accent-bg-hover)] transition-colors mx-auto cursor-pointer"
              >
                Publish Chapter 1
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {chapters.map((chapter) => (
              <div
                key={chapter.id}
                id={`chapter-row-${chapter.id}`}
                onClick={() => onSelectChapter(chapter.id)}
                className="group p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] hover:border-[var(--accent-border)] flex items-center justify-between transition-all duration-200 cursor-pointer hover:bg-[var(--bg-hover)]"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-main)] border border-[var(--border-card)] group-hover:border-[var(--accent-border)] font-serif font-black text-[var(--accent-text)] text-sm">
                    {chapter.chapterNumber}
                  </div>
                  <div>
                    <h4 className="font-serif text-base font-bold text-[var(--text-main)] group-hover:text-rose-400 transition-colors">
                      {chapter.title}
                    </h4>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] flex items-center gap-2 mt-0.5">
                      <Calendar className="h-3 w-3" />
                      Published {formattedDate(chapter.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-[10px] text-[var(--text-muted)] group-hover:text-[var(--text-main)]">
                    {chapter.views.toLocaleString()} Reads
                  </span>
                  <div className="h-6 w-6 rounded-full bg-[var(--bg-main)] flex items-center justify-center group-hover:bg-[var(--accent-bg-hover)] transition-colors">
                    <Play className="h-2.5 w-2.5 text-[var(--text-muted)] group-hover:text-rose-300 fill-current" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
export default BookDetail;
