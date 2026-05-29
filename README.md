# Noir Bloom

A self-publishing site for an author - gothic romance, dark mysteries, and horror.
Readers browse books, read chapters, leave comments, and recommend stories. The
author manages everything from a built-in admin panel.

## Tech stack

| Layer | Tech | Role (backend analogy) |
|-------|------|------------------------|
| UI | React 19 + Vite + Tailwind CSS | The frontend / templating |
| Database | **Firebase Firestore** | Your shared database (one source of truth for all visitors) |
| Auth | **Firebase Authentication** | Identity - one admin account; readers are anonymous |
| Files | **Firebase Storage** | Object store for uploaded cover/avatar/chapter images |


## One-time setup

### 1. Create a Firebase project
1. Go to <https://console.firebase.google.com> → **Add project**.
2. In the project, enable these products:
   - **Build → Firestore Database** → *Create database* (start in production mode; we deploy rules below).
   - **Build → Authentication → Sign-in method** → enable **Email/Password** *and* **Anonymous**.
   - **Build → Storage** → *Get started*.

### 2. Create your single admin account
- **Authentication → Users → Add user** → enter your email + a password.
- Copy that user's **User UID** - you'll paste it into the rules next.

### 3. Lock down the rules with your UID
- In `firestore.rules` **and** `storage.rules`, replace `ADMIN_UID` with the UID from step 2.
- Deploy the rules. Easiest is the Firebase Console:
  - **Firestore → Rules** tab → paste the contents of `firestore.rules` → **Publish**.
  - **Storage → Rules** tab → paste the contents of `storage.rules` → **Publish**.
  - *(Or, with the Firebase CLI: `firebase deploy --only firestore:rules,storage`.)*

### 4. Configure the web app
- **Project settings → General → Your apps →** register a **Web app** (`</>`), then copy the config values.
- Copy `.env.example` to `.env` and fill in the `VITE_FIREBASE_*` values.

```bash
cp .env.example .env   # then edit .env
```

### 5. Install dependencies
```bash
npm install
```

## Run locally
```bash
npm run dev        # http://localhost:3000
```
- Reader view is the default.
- To open the admin panel, append `?admin=true` to the URL (e.g. `http://localhost:3000/?admin=true`) and sign in with your admin email + password.

Other scripts:
```bash
npm run build      # production build into dist/
npm run preview    # serve the production build locally
npm run lint       # type-check (tsc --noEmit)
```

---


## How it fits together (file map)

| File | Purpose |
|------|---------|
| `src/lib/firebase.ts` | Initializes Firebase from env vars; exports `db`, `auth`, `storage` |
| `src/lib/db.ts` | The data layer - all Firestore reads/writes, image upload, and auth helpers (async) |
| `src/App.tsx` | Loads data into state, wires handlers, manages auth/navigation |
| `src/components/AuthorPanel.tsx` | Admin UI - email/password login + book/chapter/profile editing |
| `src/components/*` | Presentational reader components (Header, Hero, BookCard, BookDetail, ChapterReader) |
| `firestore.rules` / `storage.rules` | The real access control (replace `ADMIN_UID`!) |

## Security notes
- The `VITE_FIREBASE_*` config is **not secret**; it's meant to be public. Access is controlled by the security rules.
- View/read/star counts are incremented client-side, so treat them as approximate (true of most public counters). Rules restrict *who* can write, not vote-stuffing.
