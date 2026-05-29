import React from 'react';
import { Eye, Star, Clock } from 'lucide-react';
import { Book, getCategoryStyle } from '../types';

interface BookCardProps {
  book: Book;
  onSelect: (id: string) => void;
  isStarred: boolean;
  onToggleStar: (id: string, e: React.MouseEvent) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onSelect,
  isStarred,
  onToggleStar
}) => {
  return (
    <div 
      onClick={() => onSelect(book.id)}
      className="group relative flex flex-row sm:flex-col justify-between rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] overflow-hidden hover:border-[var(--accent-border)] shadow-lg sm:shadow-2xl transition-all duration-300 sm:hover:scale-[1.01] sm:hover:-translate-y-1 cursor-pointer"
    >
      {/* Glow highlight */}
      <div className="absolute inset-x-0 sm:top-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--accent-text)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none hidden sm:block"></div>
      <div className="absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b from-transparent via-[var(--accent-text)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none block sm:hidden"></div>

      <div className="flex flex-row sm:flex-col w-full h-full">
        {/* Book Cover Container */}
        <div className="relative aspect-[3/4.2] w-2/5 sm:w-full flex-shrink-0 overflow-hidden bg-[var(--bg-main)] border-r sm:border-r-0 sm:border-b border-[var(--border-card)]">
          <img 
            src={book.coverUrl} 
            alt={book.title} 
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover grayscale-[25%] group-hover:grayscale-0 sm:group-hover:scale-105 duration-700 transition-all"
          />
          
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none"></div>
          
          {/* Quick Stats Overlay (Floating top-right/bottom-left) */}
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10">
            <span className={`px-2 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full text-[8px] sm:text-[9px] font-mono font-semibold tracking-wider uppercase backdrop-blur-md ${getCategoryStyle(book.category).badge}`}>
              {book.category}
            </span>
          </div>

          <button
            onClick={(e) => onToggleStar(book.id, e)}
            className="absolute top-2 right-2 sm:top-3 sm:right-3 p-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 hover:border-amber-500/50 hover:bg-black/90 group/btn transition-all duration-200 z-10"
            title={isStarred ? "Unlike story" : "Recommend story"}
          >
            <Star 
              className={`h-3 w-3 sm:h-4 sm:w-4 transition-transform duration-300 group-hover/btn:scale-110 ${
                isStarred ? 'fill-amber-400 text-amber-400' : 'text-white/80'
              }`}
            />
          </button>

          {/* Book status indicator (Ongoing / Completed) */}
          <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 z-10">
            <span className={`px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded text-[7px] sm:text-[8px] font-mono tracking-widest uppercase flex items-center gap-1 bg-black/70 backdrop-blur-sm border ${
              book.status === 'Completed' 
                ? 'text-emerald-400 border-emerald-500/20' 
                : 'text-amber-400 border-amber-500/20'
            }`}>
              <span className={`h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full ${book.status === 'Completed' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`}></span>
              {book.status}
            </span>
          </div>
        </div>

        {/* Info & Stats Wrapper */}
        <div className="flex flex-col justify-between w-3/5 sm:w-full flex-grow relative bg-[var(--bg-main)] sm:bg-transparent">
          {/* Book Meta Content */}
          <div className="p-3 sm:p-4 pb-0 sm:pb-4 flex-grow">
            <h4 className="font-serif text-base sm:text-lg font-bold text-[var(--text-main)] tracking-wide line-clamp-2 md:line-clamp-1 group-hover:text-[var(--accent-text)] transition-colors duration-200">
              {book.title}
            </h4>
            <p className="text-[var(--text-muted)] text-[10px] sm:text-xs line-clamp-3 sm:line-clamp-3 mt-1 sm:mt-1.5 font-light leading-relaxed font-sans">
              {book.description}
            </p>
          </div>

          {/* Footer stats bar */}
          <div className="p-3 sm:p-4 pt-3 sm:pt-0 pb-3 mt-auto">
            <div className="grid grid-cols-3 border-t border-[var(--border-card)] pt-2.5 sm:pt-3 text-[10px] font-mono text-[var(--text-muted)]">
              <div className="flex flex-col items-start px-1 border-r border-[var(--border-card)] sm:border-r-0">
                <span className="text-[var(--text-muted)] font-light text-[7px] sm:text-[8px] uppercase tracking-wide opacity-80">Reads</span>
                <span className="flex items-center gap-1 text-[var(--text-main)] font-semibold mt-0.5 sm:mt-1">
                  <Eye className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[var(--accent-text)] opacity-80 shrink-0" />
                  <span className="truncate">{book.reads >= 1000 ? `${(book.reads/1000).toFixed(1)}k` : book.reads}</span>
                </span>
              </div>
              <div className="flex flex-col items-center px-1 border-r border-[var(--border-card)] sm:border-r-0">
                <span className="text-[var(--text-muted)] font-light text-[7px] sm:text-[8px] uppercase tracking-wide opacity-80">Stars</span>
                <span className="flex items-center gap-1 text-[var(--text-main)] font-semibold mt-0.5 sm:mt-1">
                  <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-500 opacity-80 shrink-0" />
                  <span className="truncate">{book.stars}</span>
                </span>
              </div>
              <div className="flex flex-col items-end px-1">
                <span className="text-[var(--text-muted)] font-light text-[7px] sm:text-[8px] uppercase tracking-wide opacity-80">Ch.</span>
                <span className="flex items-center gap-1 text-[var(--text-main)] font-semibold mt-0.5 sm:mt-1">
                  <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[var(--accent-text-violet)] opacity-80 shrink-0" />
                  <span className="truncate">{book.chapterCount}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default BookCard;
