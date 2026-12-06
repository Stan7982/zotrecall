# Changelog

## 0.4.1

- Default deck home shows All plus top-level collection decks; retain custom decks and child-collection membership.
- Remove rating badge numbers and persistent review/status explanations; retain keyboard controls and interval predictions.
- Verify default new-card learning/review transitions without changing scheduling policy.

## 0.4.0

- Deck home generated from Zotero libraries and nested collections; persistent custom filter decks.
- Browse cards with annotation creation dates and a local front/back editor without source writes.
- Start a separate review session using the play control; display exact FSRS interval predictions.
- Previous/next navigation, skip-to-end, and replacement ratings computed from the original scheduling baseline with audit events.
- Shared progress across overlapping decks; migrate previous filters to a saved deck.

## 0.3.0

- Undo the most recent rating within the current popup session; restore exact prior FSRS state while retaining invalidated review and undo audit records.
- Persist all six filter preferences, including clear-filter actions, and restore on reopen.
- Flush previously accepted state writes on shutdown.
- Add functional, failure-path and isolated native UI tests plus a GitHub publishing guide.

## 0.2.3

- Rename visible menu, window and add-on name to ZotRecall, keeping plugin identity and data paths unchanged.
- Remove personal subject labels from blue/purple colors and replace card badges with source types.

## 0.2.2

- Display safe basic HTML formatting and common Markdown in card answers.
- Preserve source text and review history; never execute HTML attributes or load remote images.
- Add renderer regression tests for HTML bold, Markdown blocks and unsafe markup.

## 0.2.1

- Replace native HTML select popups in the Zotero XUL window with inline accessible option lists; avoid overlapping native options.
- Load item data types before scanning, including after a fresh restart with group attachments.
- Fixed Zotero eight-color palette with names and swatches; remove custom hex entry.
- Add contribution/security guidance, issue template, Windows CI and release checklist. This is a local open-source-ready distribution, not a public repository release.

## 0.2.0

- Independent review popup, Space to reveal and 1–4 to rate.
- Collapsible filters, redesigned cards and pinned rating controls.

## 0.1.0

- Initial annotation flashcards, local FSRS history, source reconciliation and backups.
