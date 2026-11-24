# Offline help ecosystem

Stitchinator's Help button opens onboarding, guided tasks, a feature tour, contextual help, a user guide, offline search, troubleshooting, keyboard reference, release notes, local problem reports, and About. F1 opens help for the focused section. Ctrl+Shift+P (Command+Shift+P on macOS) searches help and assistance actions. Escape closes help or ends a tour. Browser/OS shortcuts can take precedence.

First use shows a dismissible welcome. Choose a chart, picture-pattern, or amigurumi path; use Back or Choose another path whenever needed. Additional backup, estimate, progress, export, inventory/consumption, and multi-piece guides are available. Skip persists per browser; Help → Getting Started replays welcome. The optional example creates a separate learning project through the app's normal save and pending-edit safeguards. It does not contain measured gauge or a tested finished pattern.

Tours highlight actual controls without blocking app interaction. Steps explain unavailable controls when an editor has not been opened. Locate control retries after the prerequisite is complete. Next expresses readiness to continue, not verified craft completion. Stopped tasks can be resumed from Help home. Inline contextual buttons and native title explanations supplement smart empty states. Tips appear in Help home without unsolicited popups.

Search matches words in curated titles, keywords, and article bodies, with simple plural normalization. The action palette offers help actions, not arbitrary destructive application commands. Full User Guide, FAQ, and release history are embedded as local plain-text references; browser Find searches those documents. No runtime internet connection, external fonts, analytics, or AI are required.

Troubleshooting branches explain save conflicts, unavailable estimates, failed backups, OCR issues, and empty searches. They never run repairs. Report Problem downloads a text file containing the source-baseline label, timestamp, and user-entered reproduction notes. Nothing is transmitted. Undefined capabilities display **In progress**.

## Reusing the engine

`web/help-framework.mjs` exports `mountHelp` and `searchTopics`. `web/help-content.mjs` supplies the Stitchinator adapter. Another app supplies:

- `app`, `version`, `reportFilename`, and a unique versioned `storageKey`.
- `introduction` and `topics` with stable IDs, titles, searchable keywords/text, optional DOM `target`, and related topic IDs.
- `paths`: stable IDs, titles, and `[targetId, title, instruction]` steps.
- `tour`: steps in the same format.
- `contexts`: DOM target IDs mapped to topic IDs. Major sections without explicit mappings receive the advanced reference.
- `emptyStates`: list IDs, explanatory text, navigation target/action label, and topic ID.
- `diagnostics`: symptom, yes/no question, and corresponding advisory solutions.
- A guarded async `createExample()` callback returning true only after successful creation, plus local `{title, url}` reference links.

The engine currently expects a `header .actions` insertion point and `main section` content areas, plus standard home topic IDs (`start`, `concepts`, `advanced`, `troubleshooting`, `report`, `shortcuts`, `releases`, `about`, `progress`). Adapt those shell selectors or provide compatible markup in another app. Serve both modules locally, include the help CSS, and mount after application initialization. Product strings, report metadata, DOM targets, and mutations belong in the adapter. New example content must use the destination application's save/validation protections.

Use text content rather than unsanitized HTML in articles. Keep topic IDs stable when changing labels. When a workflow changes, update its article, guided steps, related topics, context mapping, and tests together. Record product changes in [the decision log](HELP_DECISIONS.md). Source documentation remains authoritative for detailed behavior and limitations.

## Validation

Build the Rust binary before running `node tests/help-browser.cjs`. The focused test uses isolated temporary project data on port 18091, Chromium and Firefox. It checks onboarding dismissal, separate example creation, real targets and related topic IDs, Back/path switching, hidden targets, offline search, contextual F1, troubleshooting, report download, empty states, and browser errors. It does not use the real Docker data volume.

When an application modal editor opens during a guide, the runner docks inside that editor so browser modal focus restrictions do not disable its controls. Closing the editor returns the runner to the page. Keep the engine's dialog observation enabled if your app uses native modal editors.
