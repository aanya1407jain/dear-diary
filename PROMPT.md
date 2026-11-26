# Claude Code Prompt — "Dear Diary" (working name), a private digital diary for overthinkers

> Paste everything below into Claude Code in an empty folder. It's written so Claude Code builds in phases and checks in after each one.

---

## 0. Who you are and what we're building

You are a senior full-stack engineer and motion designer. Build a **private, end-to-end encrypted digital diary** web app (mobile-first PWA, works great on desktop too) for overthinkers, mostly young women, who want to write their feelings at 3am without anyone ever being able to read them.

This is **not a notes app**. It must look and behave like a **real physical diary**: a cover you open, paper pages, the date and page number on every page, ribbon bookmarks, and pages that turn on their own when full. Everything should feel tactile, soft, and handmade, through animation, texture, and sound.

The core promises, in priority order:

1. **Nobody can read it.** Not family, not friends, not us (the developers). Zero-knowledge encryption.
2. **It feels like a real diary**, not a website.
3. **It's comforting at 3am.** Dim, warm, quiet, and fast to open.

Build in the phases in section 9. **Stop after each phase**, show me how to run it, and wait for my go-ahead.

---

## 1. Tech stack (use these unless you have a strong reason not to; tell me if so)

- **Next.js 15 (App Router) + TypeScript + Tailwind CSS**
- **Motion:** Framer Motion for UI and micro-interactions, **GSAP** (+ ScrollTrigger) for the landing page and cinematic sequences, **Lenis** for smooth scrolling on marketing pages
- **Page turning:** a custom CSS 3D / WebGL page-curl. You may start with `page-flip` (StPageFlip) and replace it if it looks cheap. The turn must curl from the corner with a shadow and a highlight on the bending paper, and must be draggable by the corner.
- **Editor:** TipTap (ProseMirror), heavily customised so it looks like ink on paper, not a text box
- **Front-page / sticker canvas:** Konva (react-konva)
- **Backend:** Supabase (Auth, Postgres with Row Level Security, Storage)
- **Crypto:** `libsodium-wrappers-sumo` (Argon2id key derivation + XChaCha20-Poly1305), run client-side only
- **Local cache/offline:** IndexedDB via `idb`, storing **encrypted** data only
- **Sound:** Howler.js, small compressed audio sprites
- **PWA:** installable, offline-capable, with its own app icon and splash screen

---

## 2. Auth and privacy architecture (most important — get this right first)

Use **two separate layers**:

### Layer A: account login (who you are)
- Supabase Auth: email + password, email magic link, and Google sign-in.
- This only syncs encrypted data across devices. **It must never be enough to read entries.**

### Layer B: diary key (what unlocks the words)
- On first setup the user creates a **Diary Passphrase** (separate from the account password).
- Derive a key client-side with **Argon2id** (store the salt and parameters on the server; never store the key or the passphrase).
- Generate a random **Master Key**, encrypt it with the passphrase-derived key, and store only the wrapped master key on the server.
- Every entry, title, bookmark name, sticker placement, front-page design, mood, and uploaded image is encrypted with the master key **before** it leaves the device (XChaCha20-Poly1305, unique nonce per item).
- The server and database only ever see ciphertext plus non-sensitive metadata (ids, timestamps, page counts). Store even the entry date encrypted if feasible; use opaque ordering keys.
- **Recovery key:** at setup, show a 24-word recovery phrase (or a printable/downloadable recovery card) that also wraps the master key. Explain kindly and clearly: *"If you forget your passphrase and lose this, nobody, not even us, can recover your diary."* Make them confirm a few words before continuing.
- Support changing the passphrase (re-wrap the master key, no need to re-encrypt entries).

### Layer C: quick lock on the device (daily convenience)
- After the first unlock on a device, allow a **4–6 digit PIN or pattern lock**, plus WebAuthn/biometrics where available, to unlock a locally wrapped copy of the master key kept in IndexedDB (wrap with a non-extractable WebCrypto key).
- **Auto-lock** when the tab is hidden, the app is backgrounded, or after X minutes idle (user setting, default 2 minutes). Clear decrypted content from memory and the DOM on lock.
- After 10 wrong PINs, wipe the local key copy (the diary is still safe in the cloud, behind the passphrase).

### Extra privacy features
- **Panic / quick hide:** a double-tap on an empty corner, a triple-tap anywhere, or `Esc Esc` instantly swaps to a boring decoy screen (a plain to-do list or a calculator) and locks.
- **Disguise mode:** optional alternate PWA name and icon (for example "Notes" or "Calculator") and a neutral browser tab title and favicon.
- **Locked pages:** individual pages or entries can need a second PIN.
- No analytics on content. No third-party scripts on diary screens. Strict CSP. No content in URLs, logs, or error reports.
- Write a short, human `PRIVACY.md` and an in-app "How we keep your diary private" page.

### Database (Supabase)
Tables (all with RLS: `user_id = auth.uid()`):
`profiles`, `key_material` (salt, kdf params, wrapped_master_key, wrapped_recovery_key), `diaries` (encrypted settings: cover, size, paper, theme), `pages` (diary_id, order_key, ciphertext, nonce, updated_at), `bookmarks` (encrypted), `letters` (unsent letters, encrypted), `assets` (encrypted image blobs in a private Storage bucket).

---

## 3. The diary experience

### 3.1 The "desk" (home after unlock)
- A softly lit scene: the diary lies closed on a surface (wooden desk, bedsheet, or windowsill; it follows the theme), with subtle parallax on mouse move or device tilt.
- Tap the diary and it lifts slightly, the **clasp/ribbon/elastic band** releases (draggable), and the **cover swings open in 3D**, with a soft leather creak or paper rustle.
- A **bookshelf** view shows past/finished diaries as spines with their covers. Pull one out to reopen it.

### 3.2 Creating a diary (customisation wizard, animated and fun)
- **Cover:** vintage leather, pastel kawaii, floral fabric, dark academia, Y2K glitter, kraft scrapbook, velvet with gold foil, plain linen. Allow a cover colour, an embossed/foil title, and the user's name.
- **Size:** Pocket (A6), Classic (A5), Journal (B5). Size changes the page dimensions and how much text fits per page.
- **Paper:** ruled, dotted, grid, blank, aged/cream, pastel tints; deckled or gilded edges.
- **Ink:** pen colours (black, blue, brown, pink, purple, gel-glitter) and handwriting fonts (neat, cursive, messy-cute, typewriter). Use free Google Fonts such as Caveat, Homemade Apple, Patrick Hand, Kalam, Special Elite, and Indie Flower.
- **Ribbon bookmark colour** and closure type (clasp, elastic band, ribbon tie, tiny padlock).
- Show a live 3D preview that rotates as they choose.

### 3.3 The front page ("this diary belongs to…")
A free-form decoratable first page, like the hand-decorated diary front pages on Pinterest:
- Name / "This diary belongs to" text in many cute font styles
- Sticker packs (florals, hearts, stars, butterflies, moons, bows, cherries, ribbons, pressed flowers, cats)
- Washi tape strips (draggable, rotatable, semi-transparent)
- Polaroid photo frames (uploaded images are encrypted)
- Doodle brush (pen, marker, highlighter, glitter pen) and simple borders/frames
- Quote / lettering templates and full front-page templates to start from
- Drag, rotate, scale, layer order, undo/redo. Saved encrypted.

### 3.4 Writing (the heart of the app)
- Pages are rendered as **two-page spreads on desktop** and **single pages on mobile**.
- Every page automatically shows the **date (handwritten style) at the top of a new entry** and the **page number** in the corner. Entries flow continuously; a new day starts with a new date heading.
- **Ink feel:** each typed character fades and settles in like ink (very slight blur → sharp, tiny ink spread). Add a slight per-line baseline wobble and letter jitter so it looks handwritten, without hurting readability. Optional soft pen-scratch typing sounds (off by default, toggle in settings).
- Text sits on the paper's ruled lines exactly (line-height locked to the ruling).
- **Auto page turn:** measure overflow in real time. When the text reaches the bottom of the page, move the overflow and the caret to the next page and play the page-curl turn. Pagination must be stable when editing earlier pages (reflow subsequent pages). This is the hardest technical part; build it as an isolated, well-tested `paginate()` module.
- Manual turning: drag a page corner, swipe on mobile, arrow keys, or tap the page edge.
- **Tear-drop stain:** a button adds a subtle watercolour tear/ink-blot stain where the caret is. Also optional coffee-ring and smudge decorations.
- Formatting kept minimal and diary-like: highlighter, underline-scribble, strike-through as a pen scribble, and a heading in a bigger handwritten size.
- Stickers and washi tape can be placed on any page, not only the front page.
- Autosave (encrypted) every few seconds, with a tiny "ink dried ✓" indicator instead of "Saved".

### 3.5 Bookmarks and navigation
- **Ribbon bookmark:** drag it to a page and the diary remembers it. Open the diary straight at the ribbon.
- **Sticky tabs** on the page edge, named and colour-coded (for example "happy days", "about him", "bad days"). Tap a tab and the diary flips to that page with a rapid flip animation.
- An automatic **Contents page** at the front, listing dates and tab names with page numbers, written in the diary's handwriting font.
- **Calendar flip:** jump to a date. A **search** works over decrypted content in memory only.

### 3.6 Emotional features
- **Unsent letters:** a pocket/envelope at the back of the diary. Write a letter to someone; seal it with a wax-stamp animation. It can be reopened later, or "let go" (burn).
- **Tear out / burn a page:** for venting you don't want to keep. Rip animation (jagged edge, paper physics), crumple into a ball, gone; or burn with a slow ember edge. This permanently deletes it (with a gentle confirm).
- **Mood sticker per day** (optional), shown as a tiny sticker beside the date. A soft mood calendar in settings.
- **"On this day":** optionally shows a folded note: "A year ago you wrote…". Off by default, with an "I'm not in the mood" dismiss.
- **Gentle support:** if the user taps a "heavy day" mood several times in a row, show an optional, soft card with Indian helplines (for example Tele-MANAS 14416 and iCALL) plus a "not now" button. Never automatic content scanning, never preachy, never shared anywhere. Keep it 100% client-side.

### 3.7 3am mode
- Auto-activates between 11pm and 5am (configurable): the room goes dark, a **bedside lamp** casts a warm pool of light on the diary, the paper warms in tone, and the UI chrome fades away.
- Optional ambient sounds: rain on the window, soft fan, lo-fi. Low volume by default.
- Opening the app from the home screen must go **PIN → straight to the last page, ready to write in under 2 seconds**.

---

## 4. Visual and motion direction

Inspired by award-winning motion sites (portresearch.co, stay22.com, beevrac.fr, cuetone.co.nz, and Awwwards' animation category), adapted to a soft, cosy, girly aesthetic:

- Buttery smooth scroll (Lenis) and scroll-choreographed sections (GSAP ScrollTrigger) on the landing page
- Big expressive display typography mixing serif italics with handwritten accents; words that reveal line by line
- **Stickers** scattered across sections that wobble on hover, can be dragged, and peel at the corner
- Marquee strips of handwritten phrases ("it's 3am and I can't sleep", "dear diary…", "nobody will read this")
- A custom cursor: a tiny pen nib that leaves a fading ink trail on the landing page (not inside the editor)
- Paper grain/noise texture overlays, soft shadows, slight imperfections everywhere; nothing perfectly flat or perfectly aligned
- Spring physics for interactions (Framer Motion springs); nothing linear
- Page-transition between routes: a page-turn or "close the book" animation
- Respect `prefers-reduced-motion`: fall back to simple fades and keep everything usable
- Target 60fps on mid-range Android phones. Use GPU-friendly transforms, lazy-load heavy assets, and keep the editor fast.

### Themes (each changes cover, paper, desk scene, ink defaults, stickers, and sounds)
1. **Vintage Leather:** brown leather, cream aged paper, brass clasp, wooden desk
2. **Pastel Dream:** lilac/pink, dotted paper, bows and clouds, bedsheet with fairy lights
3. **Dark Academia:** deep green/burgundy, gold foil, candlelight
4. **Floral Garden:** fabric cover, pressed flowers, windowsill with plants
5. **Y2K Glitter:** holographic cover, gel pens, butterfly clips
6. **Scrapbook Kraft:** kraft paper, washi, polaroids, twine

Build a theme system with design tokens so new themes are just config + assets.

---

## 5. Landing page (public)
- Hero: a closed diary on a desk at night with the lamp on. On scroll it opens and the pages flip through the features.
- Sections: "For the overthinkers", "Write at 3am", "Nobody can read it, not even us" (explain the encryption simply, with a lock animation), "Make it yours" (theme carousel), "Unsent letters", a FAQ, and a CTA.
- Tone of copy: warm, relatable, a little Hinglish-friendly, never clinical.

---

## 6. Accessibility and quality
- Keyboard accessible, with screen-reader labels; the handwriting jitter must be visual only (the real text is clean in the DOM).
- High-contrast and larger-text options; a "plain font" option for readability.
- Works offline (writing queues encrypted changes and syncs later, with conflict handling per page).
- Unit tests for crypto (round-trip, wrong key fails, nonce uniqueness) and pagination; Playwright E2E for signup → set passphrase → write → page turn → lock → unlock.

---

## 7. Project structure (suggested)
```
/app            (routes: landing, auth, setup, desk, diary/[id], letters, settings)
/components     (Diary, Page, PageFlip, Cover, Desk, Bookshelf, StickerCanvas, Editor, Lamp…)
/lib/crypto     (kdf, wrap/unwrap, encrypt/decrypt, recovery phrase)
/lib/paginate   (overflow measurement + reflow)
/lib/sync       (IndexedDB cache, Supabase sync, conflict handling)
/themes         (tokens + assets per theme)
/public/sounds, /public/stickers, /public/textures
/supabase       (migrations + RLS policies)
```

---

## 8. Things you must NOT do
- Never send plaintext diary content, passphrases, or keys to the server, logs, analytics, or error trackers.
- Never make it look like a generic notes/blog app (no plain white text boxes, no default UI kits on diary screens).
- Never use dark patterns, streak guilt, or push notifications that could reveal content.
- Never auto-scan or analyse diary text, even client-side, without an explicit opt-in.

---

## 9. Build phases (stop and check in after each)

1. **Foundation:** Next.js setup, Tailwind, theme tokens, Supabase project wiring, DB migrations + RLS, basic auth screens (styled, not final).
2. **Encryption core:** passphrase setup, recovery phrase flow, master key wrap/unwrap, encrypt/decrypt utilities with tests, PIN quick-lock, auto-lock, panic hide.
3. **The diary object:** desk scene, closed diary, clasp release, 3D cover open, single-theme (Vintage Leather) paper pages with date and page numbers, manual page-curl turning.
4. **Writing:** TipTap editor on paper, ink animation, handwriting jitter, `paginate()` with auto page turn, encrypted autosave + offline sync.
5. **Customisation:** diary creation wizard (cover, size, paper, ink, closure), all 6 themes, front-page decorator with stickers/washi/polaroids/doodles.
6. **Navigation and extras:** ribbon bookmark, sticky tabs, contents page, calendar jump, search, bookshelf.
7. **Emotional features:** unsent letters with wax seal, tear-out/burn page, mood stickers, on-this-day, gentle support card, 3am mode with lamp and ambient sounds.
8. **Landing page:** full GSAP/Lenis cinematic landing with sticker interactions, marquee, ink cursor.
9. **Polish:** PWA install + disguise mode, reduced-motion, accessibility pass, performance on mobile, E2E tests, PRIVACY.md, deploy guide (Vercel + Supabase).

Start with Phase 1. Before writing code, briefly list any decisions or questions you have for me.
