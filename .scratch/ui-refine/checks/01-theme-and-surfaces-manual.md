# UI refine — manual checks (owner runs the bundle)

The agent builds and signs `target/bundle/Neris.app` but never launches it. Run these
on the signed bundle and on the preview harness (`http://localhost:1420/preview.html` and
`preview-popup.html`, theme switch top-right).

## A. Theme preference (new)

1. Launch `target/bundle/Neris.app` on a Mac that has never run this build (or delete
   `settings.json` under `~/Library/Application Support/com.taitran.neris/`).
2. Open Settings → **Appearance**. **System** is selected on first launch.
3. Choose **Dark**: window toolbar, traffic lights, tray menu, open Settings/History
   sheets and the Translate Window turn dark together.
4. Choose **Light**: everything turns light together; the Translate button stays a deep
   blue with white text (never dark text on a light blue button).
5. Choose **System** and change macOS appearance (System Settings → Appearance): while
   the app is open, the Translate Window and the sheets follow the OS change.
6. Quit and relaunch: the chosen preference is restored. Check `theme` in
   `settings.json` is `"system" | "light" | "dark"`.
7. With the app running in **Light**, press `⌥⇧D` (Quick Translate): popup is light with
   a visible shadow/border over a white app and over a dark app; no clipped shadow edges.
8. Press `⌥⇧R` (Replace) in both themes: the HUD capsule is dark translucent with white
   text in both themes (macOS HUD convention), never light.
9. Startup flash: set OS to Light, save Dark (or vice versa), quit, relaunch with
   onboarding reset (`onboarding_seen: false`) — no light/dark flash before paint.
   (If flash appears, record it: this is the `setup()` ordering risk in `_research/02-theming.md` §5.1.)

## B. Translate Window

1. Open the window: there is no glowing outline around the Source pane; the caret is
   in Source and typing works.
2. Toolbar: mark + "Neris" left, flat segmented Translate/Improve centred, History /
   Settings icon buttons right with tooltips; no shortcut footer at the bottom.
3. Source and Translation share one bordered workspace split by a hairline; Translation
   has the higher surface tone. Direction appears once per pane as plain text, not pills;
   provider appears as "· Azure" beside the direction.
4. Swap and Copy are 28px icon buttons with tooltips; Copy switches to a check icon.
5. Press Enter to translate: the skeleton shows three/four muted bars with **no**
   "Translating…" text underneath; the button shows a spinner. (Screen readers still
   hear "Translating…" via `sr-only`.)
6. Empty state reads "Press Enter to translate." and stays centred; Improve empty state
   matches.
7. Failure notice (e.g. revoke Accessibility and press the shortcut): capture notice
   has an amber-tinted row rather than a neutral card; error/destructive still reads red.
8. Vietnamese diacritics (ắ ệ ỏ ữ ợ ằ ẩ ỹ) render in Inter on both panes in both themes.

## C. Sheets and onboarding (preview is enough for visuals)

1. **Settings**: grouped inset cards per section, title-case headings (no ALL-CAPS),
   Appearance segmented control first, shortcut rows divided inside one card; Change a
   shortcut still records and shows errors inline.
2. **History**: rows have no border, meta line reads "Translate · 1 hour ago" without a
   badge box, hover fills the row; search still filters.
3. **Onboarding** (from preview): left-aligned, 26px semibold title, shortcut rows in
   one grouped card with monospace keys, Accessibility block as a single inset card.
4. **Quick Translate** (preview-popup): 16px radius card, two-layer shadow, 16px
   transparent margin around it (window height grows accordingly), header/footer 32px;
   Long answer scrolls inside the card at the 320px clamp; scene buttons switch cleanly.
5. **Replace HUD** (preview scene "hud"): capsule, no border, dark in both themes.

## E. Launch window and Dock icon

1. Quit Neris and launch `target/bundle/Neris.app`: the Translate Window opens at
   launch and Neris appears in the Dock (and ⌘Tab) while the window is open.
2. Close the Translate Window (red button): it hides, the Dock icon disappears, and the
   menu-bar item remains. Press `⌥⇧E` or use the tray menu: the window returns and so
   does the Dock icon.
3. Settings → Startup → **Open Translate Window at launch**: turn it off, quit, relaunch.
   The app starts in the menu bar only (no window, no Dock icon); `⌥⇧E` still opens the
   window. Turn it back on: launch opens the window again.
4. Existing `settings.json` without `open_window_at_launch` behaves as on (default true);
   first launch with onboarding still shows the window even if the setting is off.

## D. Commands already green

- `npm run typecheck`, `npm test` (195), `npm run build`
- `./scripts/test.sh` (UI + IPC boundary + cargo tests)
- `./scripts/build.sh` (signed `target/bundle/Neris.app`, arm64)
