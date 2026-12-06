# Release checklist

1. Update manifest version, CHANGELOG and README. Keep state-format migrations backward-safe.
2. Run scripts/build.ps1, then native integration tests in an isolated profile. Record exact tested versions and outstanding cases. Test dropdown selection with mouse and keyboard, not just DOM element existence.
3. Run scripts/package-source.ps1. Check archive contents, licenses and SHA256SUMS. Ensure no test-runtime, personal paths, user data or credentials are present.
4. Review third-party provenance and permissions; no original Zotero item writes or annotation HTML execution.
5. Before public hosting, choose the repository owner/name, enable private vulnerability reporting and confirm a maintainer contact. Review GitHub workflow permissions. This bundle has no repository URL, hosting or remote configuration.
6. Publish a tagged release with XPI, source archive, checksums, installation instructions and honest compatibility notes only after the maintainer authorizes publication. Never advertise an untested version as tested.
7. Configure a real HTTPS update feed only under maintainer control; keep manual updating documented until it exists.
