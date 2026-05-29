/**
 * Noir Bloom - Core Type Definitions
 */

/**
 * Genres - the single source of truth.
 *
 * To ADD a genre: add its name to CATEGORY_NAMES below. It immediately appears
 *   in the header nav, the book editor dropdown, and category filtering, styled
 *   with the default (rose) palette. Optionally give it its own colours by
 *   adding an entry to CATEGORY_STYLES.
 * To REMOVE a genre: delete it from CATEGORY_NAMES (and its CATEGORY_STYLES
 *   entry, if any). Note: any existing books saved under that genre stay in the
 *   database — re-categorize or delete them, or they won't show under any tab.
 */
export const CATEGORY_NAMES = ['Romance', 'Dark Mysteries', 'Horror'] as const;

export type Category = (typeof CATEGORY_NAMES)[number];

export interface CategoryStyle {
  /** Pill/badge colours: background + text + border. */
  badge: string;
  /** Header nav tab while active. */
  navActive: string;
  /** Header nav tab while inactive (muted, with hover colours). */
  navInactive: string;
}

/** Default palette (rose) — used for any genre without an explicit entry. */
const DEFAULT_CATEGORY_STYLE: CategoryStyle = {
  badge: 'bg-[var(--accent-bg)] text-[var(--accent-text)] border border-[var(--accent-border)]',
  navActive: 'bg-[var(--accent-bg)] text-[var(--accent-text)] border border-[var(--accent-border)] shadow-[var(--accent-shadow)]',
  navInactive: 'text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:bg-[var(--accent-bg-hover)]',
};

/** Per-genre colour overrides. Genres absent here use DEFAULT_CATEGORY_STYLE. */
const CATEGORY_STYLES: Partial<Record<Category, CategoryStyle>> = {
  'Dark Mysteries': {
    badge: 'bg-[var(--accent-bg-violet)] text-[var(--accent-text-violet)] border border-[var(--accent-border-violet)]',
    navActive: 'bg-[var(--accent-bg-violet)] text-[var(--accent-text-violet)] border border-[var(--accent-border-violet)] shadow-[var(--accent-shadow-violet)]',
    navInactive: 'text-[var(--text-muted)] hover:text-[var(--accent-text-violet)] hover:bg-[var(--accent-bg-violet-hover)]',
  },
  'Horror': {
    badge: 'bg-[var(--accent-bg-red)] text-[var(--accent-text-red)] border border-[var(--accent-border-red)]',
    navActive: 'bg-[var(--accent-bg-red)] text-[var(--accent-text-red)] border border-[var(--accent-border-red)]',
    navInactive: 'text-[var(--text-muted)] hover:text-[var(--accent-text-red)] hover:bg-[var(--accent-bg-red-hover)]',
  },
};

export const getCategoryStyle = (category: Category): CategoryStyle =>
  CATEGORY_STYLES[category] ?? DEFAULT_CATEGORY_STYLE;

// Tab ids for category views look like "category-Dark Mysteries".
const CATEGORY_TAB_PREFIX = 'category-';
export const categoryToTab = (category: Category): string =>
  `${CATEGORY_TAB_PREFIX}${category}`;
export const tabToCategory = (tab: string): Category | null => {
  if (!tab.startsWith(CATEGORY_TAB_PREFIX)) return null;
  const name = tab.slice(CATEGORY_TAB_PREFIX.length);
  return (CATEGORY_NAMES as readonly string[]).includes(name) ? (name as Category) : null;
};

export interface AuthorProfile {
  name: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  quote: string;
  socials: {
    twitter?: string;
    instagram?: string;
    email?: string;
  };
  updatedAt: string;
}

export interface Book {
  id: string;
  title: string;
  description: string;
  category: Category;
  status: 'Ongoing' | 'Completed';
  coverUrl: string;
  chapterCount: number;
  reads: number;
  stars: number;
  featured?: boolean; // when true, shown in the home-page hero (at most one book)
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  bookId: string;
  title: string;
  content: string; // Markdown or Paragraph text strings
  chapterNumber: number;
  createdAt: string;
  updatedAt: string;
  views: number;
}

export interface ChapterComment {
  id: string;
  chapterId: string;
  bookId: string;
  authorName: string;
  avatarSeed: string; // Used to generate a consistent mini-avatar
  content: string;
  createdAt: string;
}
