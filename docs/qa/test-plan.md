# Unplugged Board — test plan

Run: `POSTGREST_BIN=/path/to/postgrest npm run test:e2e` (see README → "Test automatici").

**How it works.** Playwright drives a real Chromium against `vite dev`. Behind it run a real Postgres 16
with every file in `supabase/migrations/` applied, the real PostgREST (v12) and a small Node gateway
(`tests/support/gateway.mjs`) that plays Supabase Auth/Storage, Gemini and Gmail. So the database access
rules (RLS) are the real ones; nothing reaches the live site or any external service.

Seed data (`tests/support/seed.sql`): admin, staff, member "Giulia" (profile + 1 CV), member "Olly";
3 live jobs, 3 live rooms, 1 expired job, 1 draft job.

Every test also fails on: a browser console error, a server 5xx, a Svelte hydration warning. Main screens
get an axe accessibility scan (WCAG 2 A/AA, serious and critical issues fail).

Desktop is 1366×900; cases tagged *(mobile)* also run on a Pixel 7.

Legend: H = happy path, E = edge case, N = negative case.

## Visitor (not logged in)

| ID | Case | Result |
|---|---|---|
| F01-H1 | Jobs board shows only live jobs, correct count *(mobile)* | ✅ |
| F01-H2 | Zone chip filters by zone | ✅ |
| F01-H3 | Search finds by title | ✅ |
| F01-H4 | Filter sheet: category + sort by pay | ✅ |
| F01-E1 | Search with accents, emoji, symbols | ✅ |
| F01-E2 | Text typed in search while the page is loading is kept | ✅ after fix (BUG-004) |
| F02-H1 | Rooms: Fremantle & Coast under $250/week *(mobile)* | ✅ |
| F03-H1 | Listing page: details shown, contacts hidden, Apply → login *(mobile)* | ✅ |
| F03-N1 | Expired and draft listings → "This listing is gone" | ✅ |
| F03-N2 | Wrong type (/r/ for a job) or bad id → 404 | ✅ |
| F04-H1 | Removal request form | ✅ |
| F05-N1 | /me, /saved, /staff, /admin → login | ✅ |
| F06 | About, privacy, terms pages + accessibility | ✅ |

## Member

| ID | Case | Result |
|---|---|---|
| M01-H1 | Sees contacts and the original post *(mobile)* | ✅ |
| M02-H1 | Save from the board → Saved → remove | ✅ |
| M02-E1 | Double click on save stays consistent | ✅ |
| M03-H1 | Report "already taken", twice without errors | ✅ |
| M04-N1 | /staff, /staff/new, /admin → 403 | ✅ |
| M04-N2 | Cannot download another member's CV | ✅ |
| M05-H1 | Profile wizard saves, hub shows progress | ✅ after fix (BUG-003) |
| M05-E1 | Values typed survive moving between steps | ✅ after fix (BUG-003) |
| M05-N1 | Profile without a name is refused | ✅ |
| M06-H1 | Upload CV, non-PDF refused, delete | ✅ |
| M07-H1 | Apply by email: AI draft → sent from own Gmail with CV attached → logged; second send blocked | ✅ |
| M07-N1 | Forged recipient address refused by the server | ✅ |
| M08-H1 | Apply by phone: short message + WhatsApp/SMS buttons | ✅ |

## Staff

| ID | Case | Result |
|---|---|---|
| S01-H1 | Dashboard *(mobile)* | ✅ |
| S02-H1 | Create a job by hand: zone from suburb, WhatsApp card stored | ✅ |
| S02-N1 | No title → refused | ✅ |
| S03-H1 | Quick Add: 6 screenshots → 3 listings, room photos on the right room, risky one as draft | ✅ |
| S03-E1 | Remove and reorder images before reading | ✅ |
| S04-H1 | Publish a draft | ✅ |
| S05-H1 | Edit, archive, renew, delete | ✅ |
| S06-H1 | Two "taken" reports hide a listing, "Keep live" restores it | ✅ |
| S07-H1 | WhatsApp daily digest text | ✅ |

## Admin

| ID | Case | Result |
|---|---|---|
| A01-H1 | Invite and remove a staff member | ✅ |
| A02-H1 | Access code on → wrong code refused, right code (any case/spaces) unlocks contacts → code off | ✅ |
| A03-N1 | Staff (not admin) → 403 on /admin | ✅ |

**Total: 38 cases, 43 runs (38 desktop + 5 mobile), 43 passed** — two consecutive clean runs.

## To check by hand (cannot be automated locally)

- Real Google login and the Gmail permission screen (needs the real Google account).
- An email really arriving in an employer's inbox with the CV attached.
- Real Gemini reading real screenshots (quality of the extraction).
- WhatsApp preview of a shared link (card image) inside the WhatsApp app.
- Drag & drop and Ctrl+V of screenshots on a real computer.
