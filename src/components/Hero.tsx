import React from 'react';
import { Sparkles, Flame, Hourglass } from 'lucide-react';
import { Book, getCategoryStyle } from '../types';

interface HeroProps {
  featuredBook: Book | null;
  onSelectBook: (id: string) => void;
  setTab: (tab: string) => void;
}

export const Hero: React.FC<HeroProps> = ({ 
  featuredBook, 
  onSelectBook,
  setTab
}) => {
  return (
    <div className="relative mb-12 rounded-2xl overflow-hidden border border-[var(--border-card)] bg-[var(--bg-card)] shadow-gothic">
      {/* Visual Ambient Overlays */}
      <div className="absolute inset-0 bg-radial-gradient from-[var(--accent-text)]/10 via-[var(--bg-main)]/10 to-transparent pointer-events-none"></div>
      <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-violet-800/10 blur-[100px] pointer-events-none"></div>
      <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-rose-800/10 blur-[100px] pointer-events-none"></div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-10 relative z-10 items-center">
        {/* Left Column: Introspective Greeting */}
        <div className="lg:col-span-7 flex flex-col gap-4 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-bg)] border border-[var(--accent-border)] text-[var(--accent-text)] font-mono text-[10px] tracking-widest uppercase mx-auto lg:mx-0 w-fit">
            <Sparkles className="h-3 w-3  animate-pulse" />
            Daily Chapter Updates • Always Free
          </div>
          
          <h2 className="font-serif text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-main)] leading-tight">
            Step Into the <br />
            <span className="text-[var(--text-main)]">
              Shaded Echoes
            </span>
          </h2>
          
          <p className="text-[var(--text-muted)] italic font-serif text-base font-light max-w-xl mx-auto lg:mx-0">
            &ldquo;There is a beauty in things that split at midnight, in ink that refuses to dry, in blood-red gardens. I write to shape the shadows that whisper in the corners of my mind.&rdquo;
          </p>

          <p className="text-[var(--text-main)] text-sm leading-relaxed max-w-xl mx-auto lg:mx-0">
            Welcome to <strong className="text-[var(--text-main)]">Noir Bloom</strong>. This is my private digital publishing desk, a sanctuary for gothic novels, breathless romances, and psychological mysteries. No premium plans, no gated walls—read in absolute peace and discover real-time chapter installments as they spill fresh from my pen.
          </p>

          <div className="flex flex-wrap justify-center lg:justify-start gap-3 mt-4">
            <button
              onClick={() => {
                const element = document.getElementById('books-grid');
                if (element) element.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-5 py-3 rounded-lg font-mono text-xs uppercase tracking-wider bg-gradient-to-r from-rose-600 to-violet-700 text-white font-semibold transition-all duration-300 hover:brightness-110 shadow-[0_4px_15px_rgba(244,63,94,0.3)] border-b border-[#ffffff]/20 cursor-pointer"
            >
              Start Reading Now
            </button>
            <button
              onClick={() => setTab('about-author')}
              className="px-5 py-3 rounded-lg font-mono text-xs uppercase tracking-wider bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] border border-[var(--border-card)] hover:text-[var(--text-main)] transition-all duration-300 cursor-pointer"
            >
              The Author&apos;s Desk
            </button>
          </div>
        </div>

        {/* Right Column: Featured Interactive Book Showcase */}
        {featuredBook && (
          <div className="lg:col-span-5">
            <div className="relative group bg-[var(--bg-main)] rounded-xl p-4 sm:p-5 border border-[var(--border-card)] transition-all duration-300 hover:border-[var(--accent-border)] shadow-2xl flex flex-row gap-3 sm:gap-5">
              
              {/* Overlay glow */}
              <div className="absolute inset-0 bg-[var(--accent-bg)]/3 opacity-0 group-hover:opacity-100 rounded-xl transition-opacity duration-300 pointer-events-none"></div>
              
              {/* Book Cover */}
              <div 
                onClick={() => onSelectBook(featuredBook.id)}
                className="w-1/3 sm:w-1/3 flex-shrink-0 aspect-[3/4.5] rounded-lg overflow-hidden shadow-lg sm:shadow-2xl relative cursor-pointer sm:group-hover:scale-[1.03] transition-all duration-300 border border-[var(--border-card)]"
              >
                <img 
                  referrerPolicy="no-referrer"
                  src={featuredBook.coverUrl} 
                  alt={featuredBook.title}
                  className="h-full w-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                />
                <div className="absolute top-1 left-1 sm:top-2 sm:left-2 px-1.5 py-[1px] sm:px-2 sm:py-0.5 rounded bg-[var(--bg-card)]/80 border border-amber-500/30 text-[7px] sm:text-[9px] font-mono text-amber-400 font-bold uppercase tracking-wider backdrop-blur-sm">
                  Featured
                </div>
              </div>

              {/* Book Info */}
              <div className="flex-1 flex flex-col justify-between overflow-hidden">
                <div>
                  <span className={`inline-block px-2 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full text-[8px] sm:text-[9px] font-mono uppercase tracking-widest font-semibold mb-1.5 sm:mb-2 truncate max-w-full ${getCategoryStyle(featuredBook.category).badge}`}>
                    {featuredBook.category}
                  </span>
                  
                  <h3 
                    onClick={() => onSelectBook(featuredBook.id)}
                    className="font-serif text-sm sm:text-lg font-bold text-[var(--text-main)] hover:text-[var(--accent-text)] transition-colors duration-200 cursor-pointer tracking-wide line-clamp-1 sm:line-clamp-2"
                  >
                    {featuredBook.title}
                  </h3>
                  
                  <p className="text-[var(--text-muted)] text-[10px] sm:text-xs line-clamp-2 sm:line-clamp-3 mt-1 sm:mt-1.5 leading-relaxed italic">
                    &ldquo;{featuredBook.description}&rdquo;
                  </p>
                </div>

                <div className="mt-2 sm:mt-4 pt-2 sm:pt-3 border-t border-[var(--border-card)] flex flex-col gap-1.5 sm:gap-2">
                  <div className="flex items-center justify-between text-[8px] sm:text-[10px] font-mono text-[var(--text-muted)]">
                    <span className="flex items-center gap-1">
                      <Flame className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-500 shrink-0" />
                      <span className="truncate">{featuredBook.reads.toLocaleString()} Reads</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Hourglass className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-violet-400 shrink-0" />
                      <span className="truncate">{featuredBook.chapterCount} Chapters</span>
                    </span>
                  </div>
                  
                  <button
                    onClick={() => onSelectBook(featuredBook.id)}
                    className="w-full py-1.5 sm:py-2 bg-[var(--accent-bg)] hover:bg-[var(--accent-bg-hover)] text-[var(--accent-text)] rounded text-center text-[9px] sm:text-xs font-mono uppercase tracking-wider border border-[var(--accent-border)] transition-all duration-200 cursor-pointer mt-1"
                  >
                    Read
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};
export default Hero;
