# Testing

Run the local checks and package the plugin:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-source.ps1
```

The build checks JavaScript syntax, runs the automated test suites, verifies the vendored FSRS checksum, and creates an XPI in `dist/`.

For a native Zotero workflow check, run `scripts/test-workflow.ps1`. It creates a separate profile with synthetic library data. Test output stays in the ignored `test-runtime*` directory.

The desktop workflow has been checked on Windows with Zotero 10.0.10. The GitHub Actions workflow builds on Windows using Node.js 24.
