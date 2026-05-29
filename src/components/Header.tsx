import React from 'react';
import { Feather, BookOpen, User } from 'lucide-react';
import { CATEGORY_NAMES, categoryToTab, getCategoryStyle } from '../types';

interface HeaderProps {
  currentTab: string;
  setTab: (tab: string) => void;
  setSelectedBookId: (id: string | null) => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setTab,
  setSelectedBookId,
  isAdmin,
  onOpenAdmin
}) => {
  const handleNav = (tabName: string) => {
    setSelectedBookId(null);
    setTab(tabName);
  };

  return (
    <header className="bg-[var(--bg-main)] border-b border-[var(--header-border)] px-4 py-3 sm:px-6 transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        
        {/* Top Row for Mobile: Logo & Theme Selector */}
        <div className="flex items-center justify-between w-full sm:w-auto">
          {/* Brand Logo & Name */}
          <div 
            onClick={() => handleNav('discover')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="relative">
              <div className="absolute -inset-1 rounded-full bg-rose-500 opacity-20 group-hover:opacity-60 blur transition duration-300"></div>
              <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#1a0b1c] to-[#0d0d18] border border-[#f43f5e]/30">
                <Feather className="h-5 w-5 text-rose-400 group-hover:rotate-12 transition-transform duration-300" />
              </div>
            </div>
            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-rose-300 to-violet-300 text-glow-rose">
                Noir Bloom
              </h1>
              <p className="font-mono text-[8px] sm:text-[9px] tracking-widest uppercase text-rose-400/70 -mt-0.5">
                Gothic Literary Canvas
              </p>
            </div>
          </div>

          {/* Theme Selector (Mobile) */}
          <div className="block sm:hidden flex items-center justify-center">
            <button
              onClick={(e) => {
                const btn = e.currentTarget;
                btn.style.transform = 'scale(0.8) rotate(180deg)';
                setTimeout(() => {
                  const current = document.documentElement.getAttribute('data-theme') || 'dark';
                  document.documentElement.setAttribute('data-theme', current === 'light' ? 'dark' : 'light');
                  btn.style.transform = 'scale(1) rotate(0deg)';
                }, 200);
              }}
              style={{ transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), background-color 0.3s' }}
              className="p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] shadow-sm flex items-center justify-center cursor-pointer"
              title="Toggle Theme"
            >
              <span className="sr-only">Toggle Theme</span>
              <svg 
                className="w-4 h-4 hidden [[data-theme='light']_&]:block"
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24" 
                xmlns="http://www.w3.org/2000/svg"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
              <svg 
                className="w-4 h-4 block [[data-theme='light']_&]:hidden"
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24" 
                xmlns="http://www.w3.org/2000/svg"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 hide-scrollbar">
          <nav className="flex items-center gap-2 whitespace-nowrap px-1">
            <button
              id="nav-discover"
              onClick={() => handleNav('discover')}
              className={`flex-shrink-0 px-3 py-1.5 rounded-md font-mono text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 ${
                currentTab === 'discover'
                  ? 'bg-[var(--accent-bg)] text-[var(--accent-text)] border border-[var(--accent-border)] shadow-[var(--accent-shadow)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Discover
            </button>

            {CATEGORY_NAMES.map((name) => {
              const tab = categoryToTab(name);
              const style = getCategoryStyle(name);
              return (
                <button
                  key={name}
                  id={`nav-${name.replace(/\s+/g, '-').toLowerCase()}`}
                  onClick={() => handleNav(tab)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-md font-mono text-xs uppercase tracking-wider transition-all duration-300 ${
                    currentTab === tab ? style.navActive : style.navInactive
                  }`}
                >
                  {name}
                </button>
              );
            })}

            <button
              id="nav-author"
              onClick={() => handleNav('about-author')}
              className={`flex-shrink-0 px-3 py-1.5 rounded-md font-mono text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 ${
                currentTab === 'about-author'
                  ? 'bg-[var(--accent-bg-blue)] text-[var(--accent-text-blue)] border border-[var(--accent-border-blue)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--accent-text-blue)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              About Me
            </button>
          </nav>
        </div>

        {/* Theme Selector (Desktop) */}
        <div className="hidden sm:flex items-center justify-center">
          <button
            onClick={(e) => {
              const btn = e.currentTarget;
              btn.style.transform = 'scale(0.8) rotate(180deg)';
              setTimeout(() => {
                const current = document.documentElement.getAttribute('data-theme') || 'dark';
                document.documentElement.setAttribute('data-theme', current === 'light' ? 'dark' : 'light');
                btn.style.transform = 'scale(1) rotate(0deg)';
              }, 200);
            }}
            style={{ transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), background-color 0.3s' }}
            className="p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] shadow-sm flex items-center justify-center cursor-pointer"
            title="Toggle Theme"
          >
            <span className="sr-only">Toggle Theme</span>
            <svg 
              className="w-4 h-4 hidden [[data-theme='light']_&]:block"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
            <svg 
              className="w-4 h-4 block [[data-theme='light']_&]:hidden"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </button>
        </div>

      </div>
    </header>
  );
};
export default Header;
