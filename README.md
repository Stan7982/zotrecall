# ZotRecall

Turn your Zotero annotations into flashcards and review them where you read.

ZotRecall brings collection-based decks, a card editor, and FSRS scheduling to Zotero. Highlights and underlines become questions; annotation comments become answers.

[Download](https://github.com/Stan7982/zotrecall/releases) · [Report an issue](https://github.com/Stan7982/zotrecall/issues) · [Changelog](CHANGELOG.md)

## Features

- **Automatic decks** — Get an All Cards deck and decks for your top-level Zotero collections, including their subcollections.
- **Custom decks** — Save filters for libraries, collections, items, attachments, annotation colors, and annotation types.
- **Browse and edit** — View source text, answers, and annotation dates side by side with an editor. Save your own wording and return to the original annotation at any time.
- **FSRS scheduling** — See the next review interval for each rating before choosing it.
- **Keyboard review** — Reveal answers, rate cards, revisit a previous card, or send an unanswered card to the end of the session.
- **Shared progress** — A card keeps the same review history across every deck it belongs to.
- **Local storage and backups** — Keep review history, custom decks, and card edits locally, with JSON backup and restore.
- **Formatted answers** — Display basic HTML and Markdown, including emphasis, lists, quotes, and code blocks.

## Installation

1. Download the `.xpi` file from [Releases](https://github.com/Stan7982/zotrecall/releases).
2. In Zotero, open **Tools → Plugins**.
3. Click the gear icon, choose **Install Plugin From File**, and select the `.xpi`.
4. Open **Tools → ZotRecall**.

Install a newer `.xpi` over the existing version to update while keeping your decks and review history.

Tested with **Zotero 10.0.10 on Windows**. The current plugin interface is in Chinese.

## Getting started

### Create your cards

Add a highlight or underline in a Zotero PDF, then write an explanation or answer in its comment:

| Zotero annotation | Flashcard |
| --- | --- |
| Highlighted or underlined text | Front |
| Annotation comment | Back |

For a question-and-answer note, use one pair per note:

```text
Q: What does "thereof" mean?
A: Of the thing just mentioned.
```

### Organize and edit

Open a deck to browse its cards. Select a card to edit its front and back in the right panel, then save. Card edits stay in ZotRecall; the original Zotero annotation is preserved.

Use **New Deck (新建卡组)** to create a saved filter. Choose a library, collection, document, color, or annotation type, give the deck a name, and save it.

### Review

Click **▶ Start Review (开始复习)** to begin.

| Key | Action |
| --- | --- |
| `Space` | Show the answer |
| `1` | Again — could not recall the answer |
| `2` | Hard — recalled correctly, with difficulty |
| `3` | Good — recalled correctly |
| `4` | Easy — recalled effortlessly |
| `←` | Revisit the previous card |
| `→` | Move forward; defer an unanswered card to the session's end |

To change a rating, return to the card, reveal its answer, and rate it again. ZotRecall replaces the earlier scheduling choice and keeps an audit record.

## Data and backups

ZotRecall stores its data in your Zotero data directory:

```text
annotation-flashcards/
  state.json
  state.json.bak
```

Open **More (更多)** to export or restore a JSON backup. Use backups with the same Zotero library setup.

## Development

Requirements: **Node.js 24** and **Windows PowerShell 5.1 or PowerShell 7**.

```powershell
# Run syntax checks and tests, then build the XPI
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1

# Package the source and generate checksums
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-source.ps1
```

Build outputs are written to `dist/`. The project uses Node's built-in test runner and a vendored [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) runtime.

For native Zotero workflow tests, run `scripts/test-workflow.ps1`, which creates a separate test profile and synthetic library.

- [Contributing](CONTRIBUTING.md)
- [Testing](docs/TESTING.md)
- [Security reporting](SECURITY.md)

## License

[MIT](LICENSE). Third-party licenses and acknowledgments are listed in [NOTICE](NOTICE) and `addon/vendor/`.
