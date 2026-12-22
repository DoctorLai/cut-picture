# Changelog

All notable user-facing changes are recorded here. This project uses a
date-based version because it is deployed directly as a static site.

## Unreleased

### Added

- A [tutorial](https://doctorlai.github.io/cut-picture/docs/), linked from the
  footer, and a `sitemap.xml` that lists every page.
- A privacy policy link in the footer, and instructions for opting out of
  personalized ads.
- Static HTML for all 25 languages, with localized titles, descriptions,
  keywords, canonical URLs, and alternate language links.
- Shareable `lang`, `width`, and `height` URL settings that stay synchronized
  with language and grid changes.
- A localized Buy Me a Coffee support link in the application footer.
- Google Analytics through the shared `doctorlai.github.io/ga.js` tag and a
  Google AdSense tag that builds can disable or point at another publisher ID.

### Changed

- Reduced ZIP preparation time by storing already-compressed PNG tiles without
  redundant recompression.
- Improved screen-reader feedback with concise settings and piece-count status
  announcements.
- Raised the development Node.js requirement to 22.22.2+ or 24.15+ to match
  the jsdom test environment.
- Moved the repository to <https://github.com/doctorlai/cut-picture> and the
  live app to <https://doctorlai.github.io/cut-picture/>. Preferences saved at
  the previous address are not carried over.

### Fixed

- Fixed tile labels that stayed in the previous language after a switch.
- Stopped status messages on translated pages from briefly showing in English.
- Reported unavailable browser storage immediately instead of claiming
  settings were saved.
- Avoided duplicate delayed saves and grid renders after row or column changes.

## 2026.9.7 - 2026-09-07

### Added

- Private, browser-based image slicing with 1–20 rows and columns.
- Pixel-complete tile previews and individual PNG downloads.
- Single ZIP download containing every generated tile.
- Drag-and-drop input, persisted preferences, and light/dark themes.
- 25 interface languages with RTL support for Arabic and Persian.
- Date-based release version and commit revision in the interface.
- Vitest coverage enforcement, pull-request coverage reports, and CI checks.
- GitHub Pages deployment and a protected-branch-safe language badge workflow.
- Contributor, support, security, and privacy documentation.

### Changed

- Replaced simultaneous multi-file downloads with one ZIP archive.
- Reduced grid dimensions automatically when an image has fewer pixels than
  the selected row or column count.

### Fixed

- Ignored stale image load callbacks after a newer file is selected.
- Handled invalid files, image decode failures, unavailable canvas contexts,
  failed tile conversion, and ZIP generation errors without leaving controls
  in an unusable state.
