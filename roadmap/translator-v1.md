# 1 — Translator v1

## Outcome

- A sentence selected in any app is translated without leaving that app.
- The result can replace the selection in place, or be read aloud.

## Scope

- A macOS menu-bar app with four global shortcuts: Quick Translate, Replace, Read Aloud, Improve.
- Direction resolution, the provider ladder with its keyless fallback, chunking, history and settings live in `core`, not in the shell.
- The minimum preferences needed for the Language Pair, provider keys, shortcuts and start-at-login.

## Not included

- Windows and Linux in v1; the core is portable, but no second platform ships here.
- App Store distribution, notarisation and auto-update.
- On-device models, OCR, cross-Mac sync and user glossaries; Gemini and Google Cloud stay documented but unwired.

## Acceptance criteria

- `⌥⇧D` shows a popup beside the cursor with the translation, and Enter replaces the Selection.
- `⌥⇧R` translates and replaces in one step with no confirmation.
- `⌥⇧S` speaks the Selection in the system voice and never speaks a translation.
- With no provider key configured, translation still answers through the keyless fallback.
- `cargo test` and `scripts/test.sh` pass from the command line.
