# Testing and acceptance

## Current evidence

The local source passed 38 JavaScript logic tests, 24 Rust tests, Rust formatting/Clippy and native offline builds. Full Chromium/Firefox workflows passed, plus focused snapping, shared picture library and amigurumi suites. Amigurumi tests use actual local OCR on selectable-text, scanned and mixed-page PDF/photo fixtures and check all seven export formats. Gallery/view screenshots and generated PDF pages were inspected.

These are synthetic technical fixtures. No real swatch/finished-piece acceptance, physical fabric accuracy or amigurumi yarn calibration is claimed. Existing alpha.20 image archives predate this Git repository. Updated Docker packaging includes OCR but still needs its own image validation and owner approval before distribution.

## USB test package follow-up — 2026-10-29

Prepared a private Linux amd64 USB package from the same tested image, tagged `stitchinator:usb-test-20261029-9e8b88f`. The package includes a compressed Docker image, Compose configuration, checksum verification, Linux start/stop scripts and reviewer instructions. Successfully exercised image loading and the launch script with separate named test volumes, localhost health/editor HTTP responses, and automatic full/manual incremental backup creation. The validation instance was stopped afterward. This extends the earlier startup smoke check; crafting acceptance and backup restore/update/rollback remain outstanding. Generated artifacts are under ignored `dist/`.

## Reproduce locally

### Fresh local baseline — 2026-10-29

Tested source commit: `9e8b88fde5c040b6a34e1e5af9cd3d4d4f7b7d24` (clean source tree before this documentation update), on Linux with Rust/Cargo 1.98.1, Node.js 22.22.1, npm 9.2.0, Playwright 1.64.1, Docker 29.1.3 and Docker Compose 2.40.3.

- Passed Rust formatting, Clippy with warnings denied, all 24 Rust tests and the locked native build.
- Passed `npm ci`, the JavaScript logic suite (38 declared test cases), and repository checks (99 source paths).
- Passed the full browser workflow and focused snapping, picture-library and amigurumi suites in both Chromium and Firefox. Amigurumi coverage included OCR imports and all seven export formats.
- Built `stitchinator:baseline` with the tested commit in its revision label. Image ID: `sha256:91771f99bf8b9fc0e61771e45a8d3badbacb64fe24839e04c2c0a6a51f43bb71`.
- Passed packaged OCR checks (Tesseract English/German data and Poppler), Compose configuration validation, and a disposable container startup with networking disabled. Startup was a process smoke check; container HTTP workflows and Compose backup/update/rollback were not exercised.

Browser launch and Docker access required execution outside the agent sandbox. The native host has English OCR data but lacks German data; passing OCR fixtures do not establish native German OCR coverage. The image includes both languages. No application code was changed, images published, or personal project data used. Real craft acceptance and Windows/macOS verification remain outstanding.

The initially recorded toolchain is Rust/Cargo 1.98.1 and Node.js 22.22.1 on Linux. CI pins Rust 1.98.1 and Node.js 22. Docker uses its declared Rust builder separately. Browser setup may download browser binaries and system packages.

```sh
cargo fmt --all --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
npm ci
npm run test:logic
cargo build --locked
npx playwright install --with-deps chromium firefox
npm run test:browser
npm run test:browser -- --snapping-only
npm run test:browser -- --pictures-only
npm run test:browser -- --amigurumi-only
python3 scripts/check_repository.py
```

Install `poppler-utils`, `tesseract-ocr`, `tesseract-ocr-eng` and `tesseract-ocr-deu` for the OCR workflows on Debian/Ubuntu. Browser suites launch a server on loopback port 18089 and isolate their collection/backups in temporary directories. Keep that port free. Test downloads/screenshots are under `/tmp`; do not use personal projects as fixtures.

## Coverage

- Gauge, shape/band estimates, stock conservation, competing commitments, corrections and released reservations.
- Project migration, version conflicts, named revisions, failed saves, backup chains, interrupted restore and safety-backup failures.
- Custom images, repeat tiles, instruction review, PDF/PNG exports, library copies and optional photos.
- Snapping to segments/arcs/connection points, tangent orientation, bypasses and drag persistence.
- Amigurumi recipe expansion, import warnings, profiles, mesh topology/finite vertices, STL normals/layout, TXT round trips and high-resolution dense charts.
- An older queued save must not announce that newer project edits are saved.

## CI and release gates

The [workflow template](ci/ci.yml.example) is prepared to perform these technical checks and build a Docker image with OCR utilities. Per owner decision, it is not installed as an active GitHub Actions workflow because the current token lacks workflow permission. The initial import claims local test results, not GitHub CI results. See [activation instructions](CI_SETUP.md). A future passing workflow will not be a release or craft approval. Before distributing a new candidate, validate the image, real crafting workflows, backup/update/rollback behavior and the intended host platforms. Record actual tool/browser/Docker versions and identify the tested commit. Do not infer historical CI results from imported documentation.

Detailed pre-Git increment records are preserved in [history](history/requirements/TESTING.md).


## Offline help ecosystem

After `cargo build --locked`, run `npm run test:help`. Isolated Chromium/Firefox checks cover first-use onboarding and dismissal persistence, optional example creation, cross-linked topics and real UI targets, guide navigation/path switching, hidden editors, search and empty results, contextual keyboard help, troubleshooting, local reports, empty states, and no remote requests. Screenshots are written under `/tmp/stitchinator-help-<browser>.png`. Tests use temporary data on port 18091, never the real collection. The Start screen is the first-use entry point; welcome tests explicitly open Replay welcome.

See [help architecture](HELP_FRAMEWORK.md) and [help decisions](HELP_DECISIONS.md). These checks do not prove craft correctness, another Inator integration, or Windows/macOS Docker support.

## Task workspaces

After `cargo build --locked`, run `npm run test:studio`. Chromium/Firefox checks use temporary data on port 18096 and cover first-use choices, one visible task/editor, chart access without scrolling, autosave, pending-preview recovery across views, pattern-source switching, guided navigation, piece-detail autosave, remembered task selection, and mobile width. Screenshots are written to `/tmp/stitchinator-studio-<browser>.png`.

The legacy feature suite uses `tests/studio-navigation.cjs` to reveal directly addressed controls through the same routing adapter as Help. It continues testing feature behavior; the studio suite independently tests visible task buttons. Help welcome tests open the optional welcome explicitly.
