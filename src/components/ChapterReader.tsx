import React, { useState } from 'react';
import { Chapter, Book, ChapterComment } from '../types';
import { ArrowLeft, Star, Heart, ArrowRight, MessageSquare, Send, BookOpen, Trash2, Edit } from 'lucide-react';

import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChapterReaderProps {
  chapter: Chapter;
  book: Book;
  allChaptersInBook: Chapter[];
  comments: ChapterComment[];
  isStarredInBook: boolean;
  onGoBackToBook: () => void;
  onSelectChapter: (id: string) => void;
  onToggleStarBook: () => void;
  onAddComment: (reviewerName: string, content: string) => void;
  isAdmin: boolean;
  onEditChapter: () => void;
  onDeleteChapter: () => void;
}

export const ChapterReader: React.FC<ChapterReaderProps> = ({
  chapter,
  book,
  allChaptersInBook,
  comments,
  isStarredInBook,
  onGoBackToBook,
  onSelectChapter,
  onToggleStarBook,
  onAddComment,
  isAdmin,
  onEditChapter,
  onDeleteChapter
}) => {
  const [commentName, setCommentName] = useState(() => localStorage.getItem('nb_comment_name') || '');
  const [newComment, setNewComment] = useState('');
  const [commentError, setCommentError] = useState('');

  // Find index and compute siblings
  const curIdx = allChaptersInBook.findIndex(ch => ch.id === chapter.id);
  const prevChapter = curIdx > 0 ? allChaptersInBook[curIdx - 1] : null;
  const nextChapter = curIdx < allChaptersInBook.length - 1 ? allChaptersInBook[curIdx + 1] : null;

  // Handle Comment Trigger
  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError('');

    if (!commentName.trim()) {
      setCommentError('Please ink a pen name to comment.');
      return;
    }
    if (!newComment.trim()) {
      setCommentError('Please write your thoughts.');
      return;
    }

    onAddComment(commentName, newComment);
    localStorage.setItem('nb_comment_name', commentName.trim());
    setNewComment('');
  };

  // Helper avatar maker
  const getAvatarFallback = (seed: string) => {
    const clean = seed.trim().toUpperCase() || 'A';
    return clean.slice(0, 2);
  };

  // Generate a soft background gradient for comments based on nickname
  const getAvatarColor = (seed: string) => {
    const chars = seed.split('').map(c => c.charCodeAt(0));
    const sum = chars.reduce((a, b) => a + b, 0);
    const hues = [
      'from-[#3c1328] to-[#12050c]', // Dark rose
      'from-[#1b1c3d] to-[#070712]', // Dark blue
      'from-[#112a23] to-[#050e0c]', // Dark emerald
      'from-[#3c2a11] to-[#140e05]', // Dark copper
      'from-[#25152a] to-[#0b060d]', // Dark violet
    ];
    return hues[sum % hues.length];
  };

  return (
    <div className="fade-in max-w-3xl mx-auto px-4 py-8">
      {/* Return link */}
      <button
        id="reader-back-to-book"
        onClick={onGoBackToBook}
        className="group mb-8 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors duration-200 cursor-pointer"
        title="Return to Table of Contents"
      >
        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
        Table of Contents • {book.title}
      </button>

      {/* Chapter header */}
      <div className="text-center mb-10 pb-6 border-b border-[var(--border-card)]">
        <span className="font-mono text-xs text-[var(--accent-text)] tracking-widest uppercase mb-1.5 block">
          Chapter {chapter.chapterNumber} of {book.chapterCount}
        </span>
        
        <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-[var(--text-main)] tracking-wide leading-tight mb-2">
          {chapter.title}
        </h2>
        
        <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider flex items-center justify-center gap-3 mt-4">
          <span>By Noir Bloom</span>
          <span>•</span>
          <span>{chapter.views.toLocaleString()} Reads Today</span>
        </div>

        {isAdmin && (
          <div className="mt-4 flex items-center justify-center gap-2 bg-[var(--accent-bg)]/20 border border-[var(--accent-border)] p-2 rounded-lg w-fit mx-auto">
            <span className="font-mono text-[10px] text-[var(--accent-text)] uppercase tracking-widest px-2">
              Episode Editor:
            </span>
            <button
              id="reader-edit-chapter"
              onClick={onEditChapter}
              className="bg-sky-950/40 hover:bg-sky-900/40 text-sky-400 px-3 py-1 rounded text-xs font-mono border border-sky-800 transition-all flex items-center gap-1 cursor-pointer"
            >
              <Edit className="h-3 w-3" />
              Edit Text
            </button>
            <button
              id="reader-delete-chapter"
              onClick={() => {
                if (window.confirm("Are you sure you want to permanently delete this chapter? Other chapter sequences will automatically re-number.")) {
                  onDeleteChapter();
                }
              }}
              className="bg-red-950/40 hover:bg-red-900/40 text-red-500 px-3 py-1 rounded text-xs font-mono border border-red-900 transition-all flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Delete Episode
            </button>
          </div>
        )}
      </div>

      {/* Main Chapter Content Panel */}
      <article className="prose prose-invert prose-rose max-w-none mb-12">
        <div className="font-serif text-[var(--text-main)] text-lg sm:text-xl leading-relaxed sm:leading-loose font-light tracking-wide space-y-6 select-text">
          <Markdown 
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({node, ...props}) => <p className="mb-6 last:mb-0" {...props} />,
              img: ({node, ...props}) => (
                <span className="block my-8 my-10 relative overflow-hidden rounded-xl border border-[var(--border-card)] shadow-2xl">
                  <img className="w-full h-auto object-cover max-h-[70vh] rounded-xl hover:scale-[1.02] transition-transform duration-700 ease-in-out" alt={props.alt || 'Chapter image'} {...props} />
                </span>
              ),
              h1: ({node, ...props}) => <h1 className="text-3xl font-bold mt-10 mb-4 text-white" {...props} />,
              h2: ({node, ...props}) => <h2 className="text-2xl font-bold mt-8 mb-4 text-white" {...props} />,
              h3: ({node, ...props}) => <h3 className="text-xl font-bold mt-6 mb-3 text-white" {...props} />,
              ul: ({node, ...props}) => <ul className="list-disc pl-6 mb-6" {...props} />,
              ol: ({node, ...props}) => <ol className="list-decimal pl-6 mb-6" {...props} />,
              blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-[var(--accent-border)] pl-4 italic opacity-80" {...props} />
            }}
          >
            {chapter.content}
          </Markdown>
        </div>
      </article>

      {/* Reading end badge */}
      <div className="text-center py-6 border-y border-[var(--border-card)] my-12 relative overflow-hidden rounded-xl">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#25152a]/20 to-transparent"></div>
        <div className="inline-block p-1 bg-black/50 border border-[#2e1026] rounded-full mb-3">
          <BookOpen className="h-4 w-4 shadow-sm text-[var(--accent-text)]" />
        </div>
        <h4 className="font-serif italic text-[var(--text-main)] text-sm">
          Thus concludes chapter {chapter.chapterNumber} of &ldquo;{book.title}&rdquo;
        </h4>
        <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mt-1">
          Daily sequels uploaded directly by Noir Bloom
        </p>
      </div>

      {/* Chapter siblings navigation */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4 mb-16">
        
        {/* Mobile: View Book Summary (Top) */}
        <button
          id="btn-return-contents"
          onClick={onGoBackToBook}
          className="md:hidden px-4 py-3 rounded-xl border border-[var(--border-card)] bg-[var(--bg-main)] font-mono text-xs uppercase tracking-wider text-[var(--text-main)] hover:text-[var(--accent-text)] transition-all text-center cursor-pointer hover:border-[var(--accent-border)]"
        >
          View Book Summary
        </button>

        {/* Left Side: Previous Chapter */}
        <div className="w-full md:w-1/3 flex">
          {prevChapter ? (
            <button
              id="btn-prev-chapter"
              onClick={() => onSelectChapter(prevChapter.id)}
              className="w-full p-3 sm:p-4 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] text-left cursor-pointer group transition-all"
            >
              <span className="font-mono text-[8px] sm:text-[9px] text-[var(--text-muted)] uppercase tracking-wider block mb-1">
                Previous Chapter
              </span>
              <span className="font-serif text-xs sm:text-sm font-semibold text-[var(--text-main)] group-hover:text-[var(--accent-text)] transition-colors flex items-center gap-1 line-clamp-1">
                <ArrowLeft className="h-3 w-3 shrink-0 group-hover:-translate-x-1 transition-transform" />
                Ch {prevChapter.chapterNumber}: {prevChapter.title}
              </span>
            </button>
          ) : (
            <div className="w-full p-3 sm:p-4 rounded-xl border border-dashed border-slate-900 text-[var(--text-muted)] text-center text-[10px] sm:text-xs font-mono flex items-center justify-center">
              First chapter
            </div>
          )}
        </div>

        {/* Center: Table of contents return (Desktop) */}
        <button
          id="btn-return-contents-desktop"
          onClick={onGoBackToBook}
          className="hidden md:block w-1/3 px-4 py-3 rounded-xl border border-[var(--border-card)] bg-[var(--bg-main)] font-mono text-xs uppercase tracking-wider text-[var(--text-main)] hover:text-[var(--accent-text)] transition-all text-center cursor-pointer hover:border-[var(--accent-border)]"
        >
          View Book Summary
        </button>

        {/* Right Side: Next Chapter */}
        <div className="w-full md:w-1/3 flex">
          {nextChapter ? (
            <button
              id="btn-next-chapter"
              onClick={() => onSelectChapter(nextChapter.id)}
              className="w-full p-3 sm:p-4 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] hover:border-[var(--accent-border-violet)] text-right cursor-pointer group transition-all"
            >
              <span className="font-mono text-[8px] sm:text-[9px] text-[var(--text-muted)] uppercase tracking-wider block mb-1">
                Read Next Chapter
              </span>
              <span className="font-serif text-xs sm:text-sm font-semibold text-[var(--text-main)] group-hover:text-[var(--accent-text)] transition-colors flex items-center justify-end gap-1 line-clamp-1">
                Ch {nextChapter.chapterNumber}: {nextChapter.title}
                <ArrowRight className="h-3 w-3 shrink-0 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
          ) : (
            <div className="w-full p-3 sm:p-4 rounded-xl border border-dashed border-slate-900 text-[var(--text-muted)] text-center text-[10px] sm:text-xs font-mono flex items-center justify-center">
              Next chapter coming!
            </div>
          )}
        </div>

      </div>

      {/* Reader's recommendation bubble */}
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-card)] flex flex-col sm:flex-row justify-between items-center gap-6 mb-16 shadow-lg">
        <div>
          <h4 className="font-serif text-lg font-bold text-[var(--text-main)]">
            Enjoying this story so far?
          </h4>
          <p className="text-[var(--text-muted)] text-xs font-light mt-1">
            Recommend this book! Every recommendation fuels Noir Bloom to write chapters faster.
          </p>
        </div>
        <button
          id="btn-reader-recommend"
          onClick={onToggleStarBook}
          className={`px-5 py-2.5 rounded-lg border font-mono text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
            isStarredInBook
              ? 'bg-amber-950/20 border-amber-500/50 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
              : 'bg-transparent hover:bg-[var(--accent-bg-hover)] border-[var(--border-card)] text-[var(--text-muted)] hover:text-amber-400 hover:border-[var(--border-card)]'
          }`}
        >
          <Star className={`h-4 w-4 ${isStarredInBook ? 'fill-amber-400 text-amber-400' : ''}`} />
          <span>{isStarredInBook ? 'Recommended' : 'Recommend Book'}</span>
        </button>
      </div>

      {/* Readers Parlor (Comments Section) */}
      <div className="border-t border-[var(--border-card)] pt-10">
        <h3 className="font-serif text-xl sm:text-2xl font-bold text-[var(--text-main)] mb-6 flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-[var(--accent-text)]" />
          The Reader&apos;s Parlor
          <span className="font-mono text-xs font-normal text-[var(--text-muted)]">({comments.length})</span>
        </h3>

        {/* Comment Ink Form */}
        <form onSubmit={handleCommentSubmit} className="mb-10 bg-[var(--bg-main)] p-5 rounded-xl border border-[var(--border-card)] shadow-inner">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="comment_name" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">
                Your Pen Name
              </label>
              <input
                id="comment_name"
                type="text"
                maxLength={25}
                placeholder="e.g., Violet_Reader"
                value={commentName}
                onChange={(e) => setCommentName(e.target.value)}
                className="w-full bg-[var(--bg-card)] border border-[var(--border-card)] rounded p-2 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)] transition-colors placeholder:text-[var(--text-muted)]"
              />
            </div>
            <div className="flex items-end text-[10px] font-mono text-[var(--text-muted)] italic pb-2 pb-0">
              No registration needed. Leave your feedback for Noir Bloom safely and instantly.
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="comment_body" className="block text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)] mb-1.5">
              Reflections on this episode
            </label>
            <textarea
              id="comment_body"
              rows={3}
              maxLength={500}
              placeholder="What did this scene leave behind in your thoughts?"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="w-full bg-[var(--bg-card)] border border-[var(--border-card)] rounded p-2.5 text-[var(--text-main)] text-sm focus:outline-none focus:border-[var(--accent-border)] transition-colors placeholder:text-[var(--text-muted)] resize-none"
            />
          </div>

          {commentError && (
            <p className="text-red-400 font-mono text-xs mb-3 flex items-center gap-1">
              <span>⚠️</span> {commentError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              id="comment-submit-btn"
              type="submit"
              className="px-4 py-2 rounded font-mono text-xs uppercase tracking-wider bg-[#200c1e] hover:bg-[#341131] border border-[#f43f5e]/30 text-[var(--accent-text)] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              Ink Reflection
            </button>
          </div>
        </form>

        {/* Comment Listing */}
        {comments.length === 0 ? (
          <div className="py-6 text-center text-[var(--text-muted)] italic text-sm font-light">
            No footprints in the parlor yet. Write the first reflection!
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <div 
                key={comment.id} 
                className="p-4 rounded-lg bg-[var(--bg-card)] border border-[var(--border-card)] flex items-start gap-3 fade-in"
              >
                {/* Visual Avatar */}
                <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${getAvatarColor(comment.avatarSeed)} flex items-center justify-center font-serif text-xs font-bold text-[var(--text-main)] border border-[var(--border-card)]/35 shrink-0`}>
                  {getAvatarFallback(comment.authorName)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-semibold text-[var(--text-main)] block truncate">
                      {comment.authorName}
                    </span>
                    <span className="font-mono text-[9px] text-[var(--text-muted)]">
                      {new Date(comment.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <p className="text-[var(--text-main)] text-xs mt-1 leading-relaxed font-light font-sans">
                    {comment.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
export default ChapterReader;
