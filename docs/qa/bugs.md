# Unplugged Board — bugs found in the full test (2026-12-12)

All bugs below were reproduced, got a test that failed first, were fixed in commit `fccba57`,
and the test now passes.

| ID | Severity | Title | Status |
|---|---|---|---|
| BUG-003 | S2 | Profile wizard loses what you typed when you change step | Fixed |
| BUG-001 | S3 | Listing cards: link inside link breaks the page for visitors | Fixed |
| BUG-002 | S3 | Listing page facts list not readable by screen readers | Fixed |
| BUG-004 | S4 | Search text typed while the page loads is wiped | Fixed |

No S1 (security, data loss) found: contacts, CVs and staff pages are blocked by the database rules for
everyone who should not see them (F03-H1, M04-N1, M04-N2, A03-N1).

---

## BUG-003 · S2 · Profile wizard loses what you typed when you change step

- **Steps:** member with a saved profile → `/me/profile` → change the phone number → **Next** → **Back**
  (or go on and save).
- **Expected:** the new phone number stays and gets saved.
- **Actual:** the field goes back to the old number as soon as the step changes; saving keeps the old one.
  Only fields untouched since the last save were safe.
- **Evidence:** test M05-E1; database still had the old phone after saving.
- **Cause:** fields were "uncontrolled" (`value={...}`); Svelte rewrote them with the saved value whenever
  the page updated. **Fix:** every field bound to the form state (`bind:value` / `bind:group`).

## BUG-001 · S3 · Listing cards: link inside link breaks the page for visitors

- **Steps:** logged out → `/jobs`.
- **Expected:** page loads cleanly.
- **Actual:** each card was a link containing the "Log in to save" link (`<a>` inside `<a>`, invalid HTML).
  The browser split the card, Svelte reported `node_invalid_placement` and `hydration_mismatch`; clicks
  on parts of the card could land in the wrong place.
- **Evidence:** console warnings caught by every visitor test.
- **Fix:** the card is an `<article>`; the title link stretches over the whole card (same look, valid HTML).

## BUG-002 · S3 · Listing page facts list not readable by screen readers

- **Steps:** open any listing → axe scan.
- **Actual:** "definition-list" serious violation: icons sat directly inside `<dl>`.
- **Fix:** each fact is a `<div>` with `<dt>` + `<dd>`; same layout.

## BUG-004 · S4 · Search text typed while the page loads is wiped

- **Steps:** slow phone/connection → open `/jobs` → start typing in search before the page is ready.
- **Expected:** text stays.
- **Actual:** when the page became interactive the box was emptied; pressing Enter searched for nothing.
- **Evidence:** test F01-E2 (scripts slowed down on purpose): value `""` instead of `picker`.
- **Fix:** the search box is bound to state, which keeps text typed before the page was ready.
