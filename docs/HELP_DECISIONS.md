# Help ecosystem decision log

## 2026-11-07 — Discovery and clarification

Initial status: requirements discussion; no implementation had started at this point. See subsequent decisions and implementation records below.

### Confirmed request

- Create a help ecosystem for Stitchinator, using `Project Documents Templates/help_outline.md` as a reference without limiting scope to it.
- Ask clarification questions before coding.
- Record decisions for later reference.

### Existing constraints

The existing project decisions in `docs/DECISIONS.md` require offline everyday operation (ADR-006), US English interface prose with selectable stitch terminology (ADR-018), and explicit Apply for proposed design changes (ADR-019). These remain applicable unless the owner revises them.

### Reference interpretation

The supplied outline is design input, not a set of approved requirements. Its library/book examples and suggestions for AI help, automatic tours, demo data, and universal menus have not been approved for Stitchinator. Help content must describe actual supported app behavior.

Existing documentation includes `docs/USER_GUIDE.md`, `docs/FAQ.md`, and `docs/DECISIONS.md`. These should inform content planning; the final content architecture is pending clarification.

### Initial questions (resolved below)

1. Initial delivery scope and whether to phase implementation.
2. Primary audience and assumed craft/software experience.
3. First guided success task.
4. Onboarding launch behavior and permission to create demo data.
5. Stitchinator-only implementation versus reusable Inator framework.
6. Required language support beyond the existing US English prose policy.

### Decision recording convention

For each resolved question or material implementation choice, record the date, decision, rationale, source (owner answer or implementation judgment), and consequences. Keep proposals separate from approved decisions. Record deferred items and acceptance evidence as work proceeds.

## 2026-11-07 — Owner-approved scope

Source: owner's numbered answers in this chat, before coding.

| ID | Decision | Rationale / consequence |
| --- | --- | --- |
| HELP-001 | Build the complete help ecosystem now; label undefined areas **In progress**. | Cover every assistance layer without presenting undefined capabilities as working features. |
| HELP-002 | Support craft beginners and experienced crafters learning the software. | Include basic stitch/gauge concepts alongside task and advanced references. |
| HELP-003 | Offer simple chart, picture-pattern adaptation, and amigurumi paths, with navigation back and selection of another path. | Users choose their first success; no single forced curriculum. |
| HELP-004 | Use the task Start screen on first use; keep welcome, Replay, and the optional example in Help. | Superseded automatic welcome following alpha feedback and the owner's authorization to streamline the full interface. Examples remain explicitly requested, separate projects. |
| HELP-005 | Include a reusable framework for other Inator apps. | Separate product content, DOM targets, and example creation from assistance UI behavior. |
| HELP-006 | Use US English help prose initially. | Preserve project-specific US/UK/German stitch terminology; additional help languages remain In progress. |

## 2026-11-07 — Implementation decisions

Source: implementation judgment within approved scope, not additional owner answers.

| ID | Decision | Rationale / consequence |
| --- | --- | --- |
| HELP-007 | Use native browser dialogs, plain JavaScript modules, and embedded Rust asset routes. | Offline operation; no new packages, external services, or CDN dependencies. |
| HELP-008 | Store welcome dismissal and guided-task position per browser in a versioned localStorage key. | Does not change project schema; clearing browser storage resets onboarding. Optional help storage failures are tolerated. |
| HELP-009 | Use a nonmodal highlighted tour/task panel. | Users can operate real controls while reading guidance. Hidden editor controls explain prerequisites and offer Locate control. Next is self-paced, not an assertion of task or craft validation. |
| HELP-010 | Create the example through the existing guarded project import flow. | Save existing work first, honor pending-edit checks, create an independent ID, and never silently replace a chart. Example is an educational 12 × 10 single-crochet sample, not a tested finished pattern. |
| HELP-011 | Keep troubleshooting deterministic and advisory; download problem reports locally. | No automatic restore, deletion, transmission, or AI. User-written report notes need review before sharing. |
| HELP-012 | Provide searchable curated articles plus local full User Guide, FAQ, and changelog references. | Search covers assistance topics and help actions; full reference documents open separately as plain text and can be searched with browser Find. |
| HELP-013 | Offer discovery tips inside the help home rather than unsolicited notifications. | Tips remain available without interrupting craft work. |
| HELP-014 | Display In progress entries for undefined/unsupported assistance or unvalidated product capabilities. | Avoid placeholder actions that appear functional. Cloud synchronization remains outside current offline scope, not a promised future feature. |
| HELP-015 | Leave the running Docker container and USB bundle unchanged. | Source changes must be validated before a separate rebuild/distribution; this request does not publish a release. |

### Remaining limits

- Cross-app reuse is enabled through the adapter contract; integration into another Inator app has not been tested.
- Guided paths are user-paced instructions, not automatic completion detectors.
- Browser/device testing is software evidence, not craft acceptance or Windows/macOS Docker verification.
- Additional task curricula and deeper automated diagnostics remain In progress; existing product controls stay usable independently.

### Validation evidence — 2026-11-07

- `cargo build --locked`: passed with embedded help assets and local reference routes.
- `cargo test --locked`: 24 Rust tests passed.
- `npm run test:logic`: existing logic suite passed.
- `cargo clippy --locked --all-targets -- -D warnings`: passed.
- `node tests/help-browser.cjs`: final checks passed in Chromium and Firefox, including save-failure blocking, example project separation, topic/target integrity, hidden-editor prerequisites, guidance operability inside modal editors, path switching, contextual F1, search/empty results, local report downloads, local reference routes, empty states, and no remote requests.
- `node tests/browser.cjs --pictures-only`: existing picture library, copy editing, photos, cross-project reuse/reload and stale-save protections passed in Chromium and Firefox.
- JavaScript syntax, repository hygiene/local links, and `git diff --check`: passed.
- Mobile help screenshot visually inspected at 390 × 844; modal text and controls fit with internal scrolling. Browser screenshots are temporary artifacts under `/tmp`.

The first browser attempt could not bind a local server inside the sandbox; the isolated test was rerun with authorization. Subsequent test issues involved opening a collapsed inventory panel and waiting for native focus restoration. They were corrected. A separate implementation issue was found during review: native modal editors make outside tour controls inert. The runner now docks inside an active modal editor and returns to the page when it closes; both browser engines verify this behavior.

The pre-existing changes to `docs/TESTING.md` were preserved; only a help-specific section was appended. No running container, data volume, USB artifact, release tag, or remote service was modified.

## 2026-11-07 — Local Docker update

Source: owner explicitly requested stopping and updating the running Docker app. This supersedes HELP-015 for the local container; the USB bundle remains unchanged.

- Stopped the old container and saved its data snapshot, checksums, and previous Compose configuration under ignored `dist/update-backup-20261107-help/`.
- Added the embedded User Guide, FAQ, and changelog to the Docker build context inputs. Rust's help routes require these files during compilation.
- Built and started `stitchinator:dev-help-20261107-1`, preserving the original `stitchinator:v0.1.0-alpha.20` tag. This is a local development build, not an approved release; source reference is explicitly `working-tree-uncommitted`.
- Updated Compose to use the new development image. Reused the same named data volume and backup/timezone mounts; access remains restricted to `127.0.0.1:8080`.
- Live health and app/help/reference routes returned HTTP 200. Served assets matched current source bytes. All three existing data files matched their pre-update checksums. Startup logs showed no errors.
