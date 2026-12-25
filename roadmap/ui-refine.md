# 10 — UI refine — dual theme and native launch

## Outcome

- Every surface looks native on macOS in both appearances, and launching Neris shows the Translate Window.

## Scope

- A System / Light / Dark preference in `settings.json` applied app-wide through `app.set_theme` (ADR-0011): Light — Neris Ocean Mist ported from `neris-auth` on `:root`, Dark — Neris Ocean on `.dark`, with `/theme.js` resolving the class before first paint.
- `open_window_at_launch` (default on) and a Dock icon while the Translate Window is open (ADR-0012).
- The app-wide refine researched in `.scratch/ui-refine/research.md`: one workspace split by a hairline, title-style headings, grouped Settings sheets, a floating popup card and a dark HUD in both themes.

## Not included

- Any new behaviour beyond appearance and launch; no new shortcut, provider or data migration.
- A shell listener for `WindowEvent::ThemeChanged`; System mode follows the webview's media query.
- Windows parity for themes or Dock visibility.

## Acceptance criteria

- Settings → Appearance switches System, Light and Dark; the choice survives relaunch and the window chrome, menu, popup and HUD follow together.
- The Quick Translate popup keeps its shadow and border in both themes; the Replace HUD stays dark in both.
- With **Open Translate Window at launch** on, launch shows the window and a Dock icon; closing the window leaves Neris in the menu bar only; turning it off starts in the menu bar.
- Files written before the new keys load as `system` and on.
- `.scratch/ui-refine/checks/01-theme-and-surfaces-manual.md` passes on the signed bundle, and `./scripts/test.sh` stays green.
