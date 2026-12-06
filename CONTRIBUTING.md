# Contributing

This is an experimental Zotero desktop plugin. Please discuss substantial changes before implementing them. English and Chinese reports are welcome.

## Development

Use Node.js 24 and Windows PowerShell 5.1 or PowerShell 7. No npm dependencies are needed.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-source.ps1
```

Test using a separate Zotero profile and data directory. Never run fixture scripts in your personal library. See docs/ACCEPTANCE.md. Include Zotero/OS versions, steps, expected and actual results in bug reports; redact document text and personal paths. Native dropdowns in a XUL window require actual desktop testing; a browser preview is insufficient.

## Pull requests

Keep changes focused. Explain the problem, behavior, checks performed, and untested cases. Add meaningful tests for scheduling, source reconciliation and persistence changes. Preserve stable library/key identity and history, read-only access to source items, transactional local saves, and full plain-text comments. Do not add analytics or external services without explicit design discussion. Do not commit test-runtime, Zotero databases, user backups, logs or credentials.

Contributions are licensed under the project's MIT license. Preserve existing copyright notices and document new dependencies and licenses in NOTICE. No CLA is required.
