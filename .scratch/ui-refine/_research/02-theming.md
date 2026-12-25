# 02 — System / Light / Dark theming: reference, Tauri v2 findings, and port plan

Research date: 2026-12-26. Sources: sibling repo `~/Desktop/neris-auth` (read-only),
this repo at `/Users/taitran/Desktop/translator`, and the exact crate versions in
this repo's `Cargo.lock` (`tauri 2.12.5`, `tauri-runtime-wry 2.12.3`, `tao 0.37.2`,
`wry 0.57.2`, `tauri-nspanel 2.1.1`, `tauri-utils 2.10.2`). Crate-source citations use
`$CARGO_REG = ~/.cargo/registry/src/index.crates.io-1949cf8c6b5b557f`. Docs citations
are official `docs.rs` / `tauri.app` pages as surfaced through Context7.

---

## 1. Reference implementation — `~/Desktop/neris-auth`

It is a Go-served React web app (CSP `script-src 'self'`, no Tauri), so its storage
is `localStorage` and its OS integration is `prefers-color-scheme`. The token
palettes and the UI pattern port directly; the persistence mechanism does not.

### 1.1 Token palettes (exact shipped HSL)

`DESIGN.md:43-48`: `:root` is **Light — Neris Ocean Mist** (default); `.dark` is
**Dark — Neris Ocean**; `@custom-variant dark (&:is(.dark *));`.

Light block: `web/src/index.css:68-106`; Dark block: `web/src/index.css:108-144`;
same values tabulated in `DESIGN.md:89-132`.

| Token | Light — Neris Ocean Mist (`:root`) | Dark — Neris Ocean (`.dark`) |
| --- | --- | --- |
| `--background` | `hsl(226, 45%, 97%)` | `hsl(234, 23%, 12%)` |
| `--foreground` | `hsl(234, 45%, 14%)` | `hsl(228, 70%, 88%)` |
| `--card` | `hsl(0, 0%, 100%)` | `hsl(232, 23%, 18%)` |
| `--card-foreground` | `hsl(234, 45%, 14%)` | `hsl(228, 70%, 88%)` |
| `--popover` | `hsl(0, 0%, 100%)` | `hsl(231, 19%, 26%)` |
| `--popover-foreground` | `hsl(234, 45%, 14%)` | `hsl(228, 70%, 88%)` |
| `--primary` | `hsl(221, 80%, 42%)` | `hsl(220, 83%, 75%)` |
| `--primary-foreground` | `hsl(0, 0%, 100%)` | `hsl(234, 23%, 12%)` |
| `--secondary` | `hsl(224, 40%, 92%)` | `hsl(231, 19%, 26%)` |
| `--secondary-foreground` | `hsl(234, 35%, 22%)` | `hsl(228, 28%, 73%)` |
| `--muted` | `hsl(226, 35%, 94%)` | `hsl(236, 25%, 13%)` |
| `--muted-foreground` | `hsl(228, 16%, 40%)` | `hsl(228, 28%, 73%)` |
| `--accent` | `hsl(220, 80%, 94%)` | `hsl(220, 83%, 75%)` |
| `--accent-foreground` | `hsl(234, 45%, 14%)` | `hsl(0, 0%, 100%)` |
| `--destructive` | `hsl(350, 70%, 45%)` | `hsl(350, 74%, 73%)` |
| `--destructive-foreground` | `hsl(0, 0%, 100%)` | `hsl(0, 0%, 100%)` |
| `--border` | `hsl(228, 25%, 88%)` | `hsl(234, 19%, 26%)` |
| `--input` | `hsl(228, 25%, 80%)` | `hsl(231, 16%, 34%)` |
| `--ring` | `hsl(221, 80%, 42%)` | `hsl(220, 83%, 75%)` |
| `--chart-1` | `hsl(221, 80%, 45%)` | `hsl(220, 83%, 75%)` |
| `--chart-2` | `hsl(172, 60%, 32%)` | `hsl(170, 47%, 69%)` |
| `--chart-3` | `hsl(38, 80%, 42%)` | `hsl(40, 69%, 78%)` |
| `--chart-4` | `hsl(352, 70%, 50%)` | `hsl(355, 71%, 77%)` |
| `--chart-5` | `hsl(266, 55%, 52%)` | `hsl(270, 81%, 80%)` |
| `--sidebar` | `hsl(226, 42%, 94%)` | `hsl(236, 25%, 13%)` |
| `--sidebar-foreground` | `hsl(234, 35%, 22%)` | `hsl(228, 40%, 80%)` |
| `--sidebar-primary` | `hsl(221, 80%, 42%)` | `hsl(220, 83%, 75%)` |
| `--sidebar-primary-foreground` | `hsl(0, 0%, 100%)` | `hsl(0, 0%, 100%)` |
| `--sidebar-accent` | `hsl(220, 60%, 90%)` | `hsl(234, 19%, 24%)` |
| `--sidebar-accent-foreground` | `hsl(234, 45%, 14%)` | `hsl(228, 70%, 88%)` |
| `--sidebar-border` | `hsl(228, 25%, 88%)` | `hsl(232, 23%, 18%)` |
| `--sidebar-ring` | `hsl(221, 80%, 42%)` | `hsl(220, 83%, 75%)` |

Other reference details worth carrying over:

- `--radius: 0.75rem` is shared by both themes (`web/src/index.css:96`).
- Shadows are **one shared set** inside `@theme inline`
  (`web/src/index.css:58-61`): `sm 0 1px 4px hsla(0,0%,0%,0.08)`, `md 0 2px 8px 0.12`,
  `lg 0 4px 16px 0.16`, `xl 0 8px 24px 0.20`. They are not per-theme; DESIGN.md does
  not give separate light elevation values.
- `body` is `bg-background text-foreground antialiased` (`web/src/index.css:155-160`);
  `::selection` uses `--primary` on `--primary-foreground` (`162-165`); scrollbars use
  `--border` / `--input` (`167-190`).
- `.ocean-glow` (`web/src/index.css:204-216`, DESIGN.md:379-393) is a decorative
  radial gradient derived from tokens via `color-mix(... var(--primary) 18% ...)` and
  `var(--chart-2) 12%`, used behind auth screens. It is token-driven and works in both
  themes unchanged.
- Reference DESIGN.md accessibility note (`DESIGN.md:633-637`): dark `--accent` (Aurora
  Blue) on white is ~2.2:1 and is a highlight surface only; light contrast is reported
  as ~16:1 foreground/background, ~6:1 muted-foreground/background.

### 1.2 Preference, resolution, class mechanism, no-flash

- Preference: `"system" | "light" | "dark"`, default `"system"`, stored in
  `localStorage` under **`neris-theme`** (`DESIGN.md:134-148`;
  `web/src/lib/theme.ts:3-25`; `web/public/theme.js:2,6-15`).
- Effective theme = `preference === "system" ? matchMedia('(prefers-color-scheme: dark)').matches : preference`
  (`web/src/lib/theme.ts:27-32`).
- Applying an effective theme toggles `.dark` on `<html>`, sets
  `root.style.colorScheme = effective` and `root.dataset.theme = effective`
  (`theme.js:17-23`; `theme.ts:42-47`). CSS also declares `color-scheme: light` on
  `:root` and `color-scheme: dark` on `.dark` (`index.css:69,109`).
- **No-flash launch:** an external, synchronous, same-origin script
  `web/public/theme.js` is loaded in `<head>` via `<script src="/theme.js"></script>`
  before the module entry (`web/index.html:10`). It is external (not inline) only
  because the web CSP keeps `script-src 'self'` (ADR-0004; DESIGN.md:140-145); this
  Tauri app has `"csp": null` (`tauri.conf.json:56-58`), so inline or external both
  work.
- React takeover: `web/src/lib/theme.ts` is a `useSyncExternalStore` store
  (`theme.ts:81-97`) with a `matchMedia` change listener while in system mode
  (`59-61`) and a `storage` listener for cross-tab sync (`63-69`);
  `setThemePreference` writes localStorage then re-applies (`71-79`).
- `index.html` also declares `<meta name="color-scheme" content="light dark">`
  (`web/index.html:6`).

### 1.3 UI toggle presentation

`web/src/components/theme-menu.tsx`:

- shadcn/Base UI `DropdownMenu` with a `DropdownMenuRadioGroup` of three
  `DropdownMenuRadioItem`s — **System / Light / Dark** with Lucide `MonitorIcon`,
  `SunIcon`, `MoonIcon` (`theme-menu.tsx:13-17,38-56`).
- Trigger is an icon-only ghost button, `aria-label="Theme"`, whose icon is the
  *effective* theme's icon (`theme-menu.tsx:21,25-37`).
- Placement: fixed top-right on auth screens (`auth-layout.tsx:21`) and in the
  console sidebar footer (`console-shell.tsx:84`).
- Selected item is marked by the radio check + `aria-checked` (DESIGN.md:146,
  360, 638).

### 1.4 Tests in the reference

Playwright browser tests (`e2e/browser_ui_test.go`): helpers at `114-186` read the
`.dark` class, computed `color-scheme`, `localStorage["neris-theme"]`, and click the
"Theme" button; `TestBrowserThemeFollowsEmulatedColorScheme` (`192`) asserts fresh
visits follow emulated light/dark; `TestBrowserThemeSwitcherPersistsAndFollowsSystem`
(`219`) asserts default System selection, Dark/Light persist across reload, and
System follows emulated scheme changes. HTTP tests assert `/theme.js` is served and
referenced (`e2e/web_ui_test.go:89-95,145-150,182`).

---

## 2. Tauri v2 / WKWebView findings

### 2.1 Theme type and APIs

- `tauri::Theme` is only `{ Light, Dark }` — there is **no `System` variant**;
  `Option<Theme>` with `None` means "follow the system"
  (`$CARGO_REG/tauri-utils-2.10.2/src/lib.rs:228-233`; JS docs for `setTheme(null)`).
- Rust:
  - `AppHandle::set_theme(&self, theme: Option<Theme>)` (`$CARGO_REG/tauri-2.12.5/src/app.rs:941-963`),
    also `App::set_theme`, `Window::set_theme` (`src/window/mod.rs:1990-1998`),
    `WebviewWindow::set_theme` (`src/webview/webview_window.rs:2422-2424`).
  - Docs: "**Linux / macOS: Theme is app-wide and not specific to this window**;
    iOS/Android unsupported" (`src/window/mod.rs:1994-1995`, docs.rs
    `WebviewWindow::set_theme`). `AppHandle::set_theme` is app-wide everywhere.
  - Getter: `Window::theme() -> Result<Theme>` / `WebviewWindow::theme()`
    (`src/window/mod.rs:1829-1832`, `src/webview/webview_window.rs:2009`); macOS
    10.14+ only.
- JS: `getCurrentWindow().setTheme(theme | null)` (since 2.0.0) and
  `getCurrentWindow().onThemeChanged(({payload}) => ...)` — requires
  `core:window:allow-set-theme`, **not** included in `core:window:default`
  (https://tauri.app/reference/javascript/api/namespacewindow/;
  https://tauri.app/reference/javascript/api/namespacewebviewwindow/). We do not
  need this if Rust sets the theme.

### 2.2 What `set_theme` actually does on macOS (and what it affects)

- `tauri-runtime-wry` dispatches `SetTheme` to `tao`: for an app-level call it
  calls `event_loop.set_theme(...)` and then also pushes the theme through every
  window's tao setter because "on macOS tao caches each window's theme and only
  refreshes it from the system-wide appearance change notification, which the
  app-level `NSApp.setAppearance` call never posts"
  (`$CARGO_REG/tauri-runtime-wry-2.12.3/src/lib.rs:4078-4094`). Window-level
  `WindowMessage::SetTheme` calls `window.set_theme(...)` (`lib.rs:3568-3570`).
- `tao` on macOS implements this as **`NSApplication.sharedApplication.setAppearance:`**
  with `NSAppearanceNameAqua` (Light), `NSAppearanceNameDarkAqua` (Dark), or `nil`
  (System) (`$CARGO_REG/tao-0.37.2/src/platform_impl/macos/window.rs:344-388`,
  `event_loop.rs:137-139`, `window.rs:1489-1493`). It is process-wide; there is no
  per-window appearance in Tauri's macOS implementation.
- Because it is `NSApp.appearance`, it applies to every window and AppKit surface
  in the process: the main window's overlay title bar and traffic lights, native
  sheets/dialogs (`tauri-plugin-dialog`), tray menu, any NSPanel (popup, HUD) that
  inherits app appearance, and each WKWebView's effective appearance.
- `tauri-nspanel 2.1.1` exposes **no** theme/appearance API (no `appearance` /
  `theme` references in its `src/`); panels inherit `NSApp`/window appearance, so
  they follow `app.set_theme` automatically.

### 2.3 Listening to system theme changes

- Rust: `WindowEvent::ThemeChanged(Theme)` — "The system window theme has changed.
  **Only delivered if the window `theme` is `None`**"
  (`$CARGO_REG/tauri-2.12.5/src/app.rs:144-151`;
  https://docs.rs/tauri/latest/tauri/enum.WindowEvent.html). On macOS tao emits it
  from `effectiveAppearanceDidChange:` when the freshly-read `NSApp.effectiveAppearance`
  differs from the window's cached theme
  (`tao-0.37.2/src/platform_impl/macos/window_delegate.rs:517-537`). So it fires for
  real OS appearance changes in System mode, but **not** as a confirmation of a
  programmatic `set_theme` (see the `tauri-runtime-wry` comment above).
- Tauri re-emits it to JS as **`tauri://theme-changed`**
  (`$CARGO_REG/tauri-2.12.5/src/manager/window.rs:35,278`;
  `TauriEvent.WINDOW_THEME_CHANGED` in
  https://tauri.app/reference/javascript/api/namespaceevent/).
  `Window::onThemeChanged` is the JS listener (event is window-scoped; in
  `@tauri-apps/api/window`). Note this repo's IPC rule: only `ui/src/ipc.ts` may
  import `@tauri-apps/*` (`scripts/test.sh` boundary check), so any JS use of
  `onThemeChanged` must be wrapped there.
- In practice the frontend does not need this event if the CSS resolves from
  `prefers-color-scheme` / `matchMedia`, which WKWebView updates itself.

### 2.4 `tauri.conf.json` `theme` and window creation order

- `windows[].theme: Option<Theme>` — "The initial window theme. Defaults to the
  system theme. Only implemented on Windows and macOS 10.14+"
  (`$CARGO_REG/tauri-utils-2.10.2/src/config.rs:2104-2105`). It is **per-window on
  Windows** but **app-wide on macOS**: at NSWindow creation tao does
  `if let Some(theme) = preferred_theme { set_ns_theme(Some(theme)) }`
  (`tao-0.37.2/src/platform_impl/macos/window.rs:571-594`). Today `main` has
  `"theme": "Dark"` (`crates/app/tauri.conf.json:23`), so it forces `NSApp`
  dark for the whole app at window creation; popup and HUD have no `theme` and
  inherit it.
- **Window creation happens before the `.setup()` hook**: Tauri's internal `setup`
  builds every `app.windows[].create` config window first, then calls the user hook
  (`$CARGO_REG/tauri-2.12.5/src/app.rs:2688-2704`). So a startup theme read from
  `settings.json` in `.setup()` is applied *after* the webviews were created —
  which is safe here only because all three windows are declared `"visible": false`
  (`tauri.conf.json:22,34,48`) and shown later (`main.rs:1157-1210`).

### 2.5 Does WKWebView `prefers-color-scheme` follow the Tauri theme on macOS?

- wry has **no macOS `set_theme`** for the webview; tauri-runtime-wry only forwards
  `TaoWindowEvent::ThemeChanged` to `webview.set_theme(...)` under `#[cfg(windows)]`
  (`$CARGO_REG/tauri-runtime-wry-2.12.3/src/lib.rs:4239-4252`; no `Theme` in
  `wry-0.57.2/src/wkwebview/mod.rs`). On macOS, WKWebView derives
  `prefers-color-scheme` from its effective `NSAppearance`, which inherits from
  `NSApp.appearance`. Therefore forcing the app theme with `app.set_theme` should
  flip `prefers-color-scheme` in **all** webviews (main, popup, HUD, native sheets
  rendered inside the same WKWebView).
- Caveat: this is AppKit/WKWebView behavior, not something Tauri documents
  explicitly; verify on the signed bundle (the agent builds, the owner launches).
  If a WKWebView ever fails to follow the forced appearance, the fallback is to
  set the `.dark` class from data the shell provides (see §4 step 4 / §5).
- In the browser preview harness (`vite dev`), `prefers-color-scheme` is the
  browser/OS setting, not Tauri.

### 2.6 Background colour, transparency, white-flash avoidance

- Config `windows[].backgroundColor: Option<Color>` — "Set the window and webview
  background color" (https://tauri.app/reference/config/;
  `$CARGO_REG/tauri-utils-2.10.2/src/config.rs:2229-2237`). It is a static config
  value, so it cannot be theme-aware by itself.
- macOS creation (`tao`): if `transparent || background_color.is_some()`, tao sets
  `ns_window.setBackgroundColor` (clear when transparent, else the colour)
  (`tao/window.rs:523-536`); `backgroundColor` arrives at
  `tauri-runtime-wry/src/lib.rs:3995-4035`. Runtime `window.set_background_color`
  sets `NSWindow.backgroundColor` (`tao/window.rs:880`).
- wry at WKWebView creation: if `transparent || background_color.is_some()` it sets
  the private KVC key `drawsBackground = false` on the WKWebView config and, on
  macOS 12+, sets `underPageBackgroundColor` from `background_color`
  (`wry-0.57.2/src/wkwebview/mod.rs:413-418,470-487`). Runtime
  `set_background_color` on macOS only flips `drawsBackground=false` and
  `underPageBackgroundColor`; it does **not** paint a real webview colour
  (`wkwebview/mod.rs:1034-1082`). Tauri docs state this plainly: "macOS: Not
  implemented for the webview layer" (`tauri-2.12.5/src/webview/webview_window.rs:2394-2411`;
  https://tauri.app/reference/javascript/api/namespacewindow/ says
  `setBackgroundColor` since 2.1.0 requires `core:window:allow-set-background-color`
  and `core:webview:allow-set-webview-background-color`).
- Consequences for this app:
  - popup and HUD already have `"transparent": true` (`tauri.conf.json:33,47`) →
    transparent NSWindow + WKWebView without background drawing; `body.popup-page,
    body.hud-page { background: transparent }` (`ui/src/index.css:165-170`) is
    what makes the rounded card float.
  - main has neither `transparent` nor `backgroundColor`, so WKWebView keeps its
    default opaque white/`drawsBackground` until CSS paints — but the window is
    hidden until after CSS has loaded in practice, and the theme can be forced in
    `setup()` before `show()`. Setting a static `backgroundColor` is not useful
    for a dual-theme app (it would be wrong in one theme); the robust no-flash
    tools are the hidden window + pre-paint CSS script + `color-scheme`.
  - `color-scheme` CSS on `:root`/`.dark` tells WKWebView which system canvas
    colour (light/dark) to use for overscroll and native controls, preventing a
    white canvas under a dark page.

### 2.7 `ns_window()` / NSAppearance fallback

- Tauri exposes `WebviewWindow::ns_window()` and `ns_view()` (already used for the
  popup's first-responder fix, `crates/app/src/panel.rs:190-199`). If the Tauri API
  is insufficient — e.g. needing to set `NSApp.setAppearance` synchronously before
  the event loop processes the queued `SetTheme` message, or a per-window override
  via `NSWindow.setAppearance:` — `crates/platform-macos` is the only crate allowed
  to touch AppKit (`crates/platform-macos/src/lib.rs:1-2`), so add a small
  `set_appearance(preference)` helper there using `objc2`/`objc2-app-kit`
  (`NSAppearanceNameAqua` / `NSAppearanceNameDarkAqua` / nil). Prefer
  `app.set_theme(...)` first; only reach for AppKit if the launch-time ordering
  causes a visible flash or testing shows WKWebView does not follow.

---

## 3. Current repo — state and exact touchpoints

### 3.1 CSS / HTML (dark-only is hard-wired)

`ui/src/index.css`:

- Lines 7-12: comment "The app is dark-only…" and `@custom-variant dark (&:is(.dark *));`.
- Lines 14-67: `@theme inline`; shadows are fixed dark-theme values at 63-66
  (`hsla(0,0%,0%,0.08–0.20)`), identical to neris-auth.
- Lines 69-107: **dark palette is in `:root`** (same HSL values as neris-auth's
  `.dark` block); there is no `.dark` token block and no light palette.
- Lines 109-182 `@layer base`: `html { color-scheme: dark; }` at 114-117;
  selection tokens 134-137; scrollbars 139-163; transparent popup/HUD bodies
  165-170; `prefers-reduced-motion` shortening 172-181.

Every HTML entry hard-codes `<html class="dark">`:

- `ui/index.html:2` (main)
- `ui/popup.html:2,8` (popup, `body.popup-page`)
- `ui/hud.html:2,8` (HUD, `body.hud-page`)
- `ui/preview.html:8`, `ui/preview-popup.html:2` (dev harness)

Vite builds only `index.html`, `popup.html`, `hud.html` (`ui/vite.config.ts:22-29`).
There is no `ui/public/` directory yet (so a `theme.js` would be a new file there).
All three pages import the same `ui/src/index.css` (`main.tsx:5`, `popup.tsx:5`,
`hud.tsx:5`).

### 3.2 Tauri config and Rust window setup

- `crates/app/tauri.conf.json`:
  - main window lines 15-26: `visible: false` (22), **`"theme": "Dark"` (23)**,
    `titleBarStyle: "Overlay"` (24), `hiddenTitle: true` (25).
  - popup lines 27-40: `transparent: true` (33), `visible: false` (34),
    `focus: false`, `decorations: false`, `alwaysOnTop`.
  - HUD lines 41-54: `transparent: true` (47), `visible: false` (48), same.
  - `"csp": null` (56-58) — no CSP constraint on how a pre-paint script is loaded.
- `crates/app/capabilities/default.json:5-9`: windows `main/popup/hud`, permissions
  only `core:default` + `core:window:allow-start-dragging` — no
  `core:window:allow-set-theme` (so JS `setTheme` would need a permission; Rust
  `app.set_theme` does not).
- `crates/app/src/main.rs`:
  - `.setup(|app| { ... })` at 1128: reads settings at 1134-1140 (falls back to
    default bindings if unreadable), builds tray at 1143 (tray icon is a template
    image, "stays legible in both appearances", 973-989), `panel::prepare` 1157,
    `hud::prepare` 1160, restores frame, registers shortcuts; first launch shows
    main at 1202-1210.
  - No code anywhere in `crates/` calls `set_theme`, `theme`, `set_background_color`,
    or `NSAppearance` today (grep: only `tauri.conf.json:23`).
  - `save_settings` command at 418-441: loads old `auto_check_updates` (422-426),
    forces `shortcuts_version` (427-431), `state.engine.save_settings(...)` (432),
    and side-effects the updater when `auto_check_updates` changed (433-435). This
    is the natural place to side-effect `app.set_theme` when `theme` changes.
  - `complete_onboarding` (`crates/core/src/engine.rs:368-376`) loads, sets
    `onboarding_seen`, saves — preserves other fields.
  - Reset (`crates/app/src/workflows.rs:353-423`, `shortcuts::settings_after_reset`
    at `crates/app/src/shortcuts.rs:327-333`) clones current settings and changes
    only language pair + shortcuts, so a `theme` field is preserved by "Reset
    shortcuts and language pair".
- `crates/app/src/panel.rs` / `hud.rs`: NSPanel conversion, no appearance handling;
  panels inherit app appearance.

### 3.3 Settings model and persistence (Rust)

- `crates/core/src/model.rs:122-153`: `Settings` struct (`language_pair`,
  `shortcuts`, `start_at_login`, `azure_region`, `onboarding_seen`,
  `auto_check_updates`, `save_history`, `shortcuts_version`). Fields added later use
  `#[serde(default)]` / `#[serde(default = "...")]` so old files load
  (`125-152`). `Default` at `166-179`. Existing serde-compat tests at `447-467`
  (load an old JSON without newer fields).
- Persistence: `crates/platform-macos/src/settings_file.rs:31-59` loads/saves
  `settings.json` under Application Support; missing file → `Settings::default()`
  (47). Old-file tests use JSON fixtures (e.g. `130-169`).
- Any new field in `Settings` is automatically in `get_settings` / `save_settings`
  wire shapes (`main.rs:412-441`; TS `Settings` in `ui/src/ipc.ts:40-55`).
- Rust literals to watch: tests mostly use `..Settings::default()` (unaffected).
  Full literals: `crates/platform-macos/src/settings_file.rs:122-128`,
  `crates/core/tests/engine_seam.rs` (uses struct update / `save_history` fields).
  Adding `theme` with `#[serde(default)]` does not require a migration or version
  bump; add one model test that JSON written before the field loads as `system`.

### 3.4 Settings UI / write protocol (TS) and tests

- `ui/src/ipc.ts:40-55`: `Settings` interface (mirrors serde names). Needs
  `theme: "system" | "light" | "dark"` and a `ThemePreference` type; a new wrapper
  only if JS theme APIs are used (none needed with the app-wide approach).
- `ui/src/settingsWrite.ts`:
  - `SettingsMutation` union at 24-32; `PlainSettingsMutation` 35-38.
  - `change()` switch at 131-315; patterns to copy: `auto_check_updates` 185-212 and
    `save_history` 213-238 (read current via `effects.read()`, no-op returns
    `{mirror:{kind:"settings",settings:current},notice:null}`, otherwise
    `{...current, field: value}`, `effects.save(next)`, return mirror + notice;
    failure uses shared `SAVE_FAILED`).
  - `settingsWriter` wired to `ipc.getSettings` / `ipc.saveSettings` at 322-329.
- `ui/src/SettingsPane.tsx`:
  - Sections: Language Pair (278-318), Startup (320-339), History (341-362),
    Shortcuts (364-434), Providers (436-441), Updates (443-448), Reset (450-491);
    `Section` helper 498-508. A new "Appearance" section belongs beside Startup or
    at the top. Existing handler patterns: `saveHistory` 140-157, `savePair` 216-231.
  - There is no theme control today. The reference's dropdown menu is in
    `neris-auth/web/src/components/theme-menu.tsx:19-59`; here a 3-option segmented
    control in Settings (and optionally a header menu in `AppShell.tsx:75-107` next
    to History/Settings icons) fits the existing Settings sheet.
- Fixtures that must gain a `theme` field (typecheck will enforce): `ui/src/preview/mockIpc.ts:20-33`,
  `ui/src/settingsWrite.test.ts:14-28`, `ui/src/shortcuts.test.ts:18-28`,
  `ui/src/providerKey.test.ts:15-28`, `ui/src/providerStatus.test.ts:20-32`.
- Tests to add: theme case(s) in `ui/src/settingsWrite.test.ts` (same pattern as
  `save_history` tests around 285-320), plus a small pure `resolveTheme` test if the
  TS side needs effective-theme logic. There are no DOM/visual tests (vitest only
  pure logic; `scripts/test.sh`), so visual verification is via the preview harness
  and owner-run bundle per `.claude/skills/neris-ui/SKILL.md:64-72`.

### 3.5 Surfaces and hard-coded dark assumptions

- Main window shell: `AppShell.tsx:49` `bg-background text-foreground`; toolbar
  `border-border/60`, tabs `bg-muted/80` (65), footer `border-border/60`, Kbd
  `bg-muted/60` (114,120). Translate panes: cards
  `rounded-xl border border-border/70 bg-card shadow-sm` (`TranslatePanes.tsx:78,135`),
  focus-within ring `ring-ring/15` (78), textarea has `dark:bg-transparent` (98),
  pills `bg-muted/70` (85,138), skeleton `bg-foreground/10` (281-284).
- Settings rows/pills: `bg-card/50` (`SettingsPane.tsx:380`, `Onboarding.tsx:129`,
  `ProviderSettings.tsx:35`, `ProviderKeyRow.tsx:67`), `bg-card/60`
  (`SettingsPane.tsx:353`, `UpdateSettings.tsx:138`, `NoticeView.tsx:31-33`).
  History: `hover:bg-muted/50`, badge `bg-background/40` (`HistorySheet.tsx:95,100`).
- Generated shadcn components contain class-based `dark:` branches that rely on
  `.dark` being on `<html>`: `button.tsx:6,12,16,18`, `input.tsx:11`,
  `textarea.tsx:9`, `select.tsx:43,85`, `switch.tsx:16,23`, `tabs.tsx:30,60-62`,
  `badge.tsx:15,19`, `kbd.tsx:8`. Keeping `.dark` toggling (not switching to pure
  media variants) is important so these continue to resolve.
- Overlays: `dialog.tsx:32` and `sheet.tsx:31` use `bg-black/10` +
  `backdrop-blur-xs`; dialog content `bg-popover … shadow-lg ring-1 ring-foreground/10`
  (`dialog.tsx:57`), footer `bg-muted/50` (`106`). Onboarding uses `Dialog`
  (`Onboarding.tsx:6-13`), inside the main webview (not a window).
- Popup (`PopupView.tsx:226-299`): outer `p-2.5` (10px transparent padding), card
  `rounded-lg border border-border/40 bg-card text-card-foreground shadow-lg`
  (227), header/footer `border-border/40` (230,281). Body transparent
  (`index.css:165-170`).
- HUD (`HudView.tsx:60-69`): capsule `rounded-lg border border-border/40 bg-card
  px-3 py-1.5 … shadow-lg`, `p-2.5` outer padding in `HudView.tsx:50`.
- Preview harness: `PreviewApp.tsx` draws the real shell with mocked IPC and
  `bg-background`; `PopupPreview.tsx:147` has a **dark-only checkerboard**
  `rgba(255,255,255,0.05)` (invisible in light) and `bg-background` wrapper (125).
  `preview/main.tsx` calls `mockIpc()` (`mockIpc.ts` holds `MOCK_SETTINGS`).
- Raw colors in `ui/src` are otherwise absent; everything else goes through tokens.
  Shadows are the only non-tokenized visual values (in `index.css:63-66`).

### 3.6 Docs / skills / ADRs asserting dark-only (need updating)

- `DESIGN.md:16` ("Theme | **Dark-only** — no light mode"), `DESIGN.md:227`
  ("Dark-only | All surfaces are dark; no light mode toggle exists"), `DESIGN.md:265`
  (table "Theme | Dark | Dark / Light"), plus Color System section (35-95) only lists
  dark tokens; elevation/overlay notes 169-176, 231-257. Add the Ocean Mist light
  table and new Theme Rules.
- `.claude/skills/neris-ui/SKILL.md:3` (description says "dark-only rules") and
  rule 1 at lines 35-37 ("Dark-only. `<html class="dark">` is permanent. Never add
  a light branch, a `dark:` variant, or a theme toggle.").
- `docs/adr/0006-tailwind-and-shadcn-for-ui.md:9` ("Dark-only."). Either amend with
  a note or add a new ADR for the dual-theme decision.
- `.scratch/ui-redesign/spec.md:23,73,141` (A3 "Dark-only, enforced rather than
  implied"; out-of-scope "A light theme, a theme toggle, or following the system
  appearance") and `.scratch/ui-redesign/issues/01-ui-foundation.md:16,53-55`,
  `03-window-shell.md:9,23` (`theme: "Dark"`). These are historical spec files;
  annotate or leave, but the skill and DESIGN.md are live guidance.
- `roadmap/ui-redesign.md:16` lists a light theme / system following as
  out-of-scope for that milestone; the new roadmap brief/feature doc should
  supersede it.
- `docs/adr/0005-non-activating-panel-popup.md` still applies (panels/transparency);
  no change needed, but it is relevant context for popup/HUD light review.

---

## 4. Recommended architecture

**Core decision:** make `Settings.theme` in `settings.json` the single source of
truth, and make the **native app appearance** the bridge. Rust reads the saved
preference at startup and on save and calls `app.set_theme(...)`; `NSApp.appearance`
is app-wide, so the main window chrome, traffic lights, native dialogs, tray menu,
popup NSPanel, HUD NSPanel, and every WKWebView's `prefers-color-scheme` all switch
together. The web pages only need CSS tokens that resolve from the effective scheme
(`.dark` class driven by `matchMedia`, applied pre-paint). No localStorage, no
per-window settings reads in the popup/HUD, no JS `setTheme` permission.

Why not copy `localStorage` + `neris-theme` verbatim: (1) Rust must know the theme
before any webview paints and to style native surfaces; (2) `settings.json` is this
app's documented persistence surface (`settings_file.rs:1-2`) and already carries
every preference; (3) popup/HUD are separate documents, so a shell-owned setting +
app-wide appearance avoids three-way sync. (If JS `prefers-color-scheme` ever proves
not to follow the forced appearance, see the fallback in §5.)

### Step 1 — Core model (`crates/core/src/model.rs`)

1. Add near `Settings` (before line 122):

   ```rust
   #[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "snake_case")]
   pub enum ThemePreference {
       #[default]
       System,
       Light,
       Dark,
   }
   ```

   Wire shape: `"theme": "system" | "light" | "dark"` (matches the reference
   vocabulary and future TS union).
2. In `Settings` (122-153) add:

   ```rust
   /// Appearance preference. Files written before themes existed load as
   /// `system`, which follows the Mac's appearance.
   #[serde(default)]
   pub theme: ThemePreference,
   ```

   `#[serde(default)]` gives `System` for old files — no migration/version bump, no
   reset interaction (`settings_after_reset` clones `..current`, `shortcuts.rs:327-333`).
3. Initialize `theme: ThemePreference::System` in `Default` (166-179).
4. Add a serde-compat test alongside `model.rs:447-467`: an old JSON without
   `theme` deserializes with `system`, and `Settings::default().theme == System`.

### Step 2 — Shell: set the native appearance (`crates/app`)

1. `crates/app/tauri.conf.json:23`: **remove `"theme": "Dark"`** from the main
   window. Leave popup/HUD as-is (no `theme`; already `transparent` + hidden). Do
   not add a static `backgroundColor` (cannot be dual-theme).
2. Add a small helper in `crates/app/src/main.rs` (or a new `theme.rs`):

   ```rust
   fn apply_theme(app: &tauri::AppHandle, preference: ThemePreference) {
       let theme = match preference {
           ThemePreference::System => None,
           ThemePreference::Light => Some(tauri::Theme::Light),
           ThemePreference::Dark => Some(tauri::Theme::Dark),
       };
       app.set_theme(theme); // macOS: NSApp.setAppearance, app-wide
   }
   ```

   `AppHandle::set_theme(None)` returns to following the system; per Tauri docs the
   macOS call is app-wide (`window/mod.rs:1994-1995`).
3. In `.setup()` (`main.rs:1128`), immediately after reading settings (1134-1140)
   and **before** anything is shown, call `apply_theme(app.handle(), settings.theme)`
   (use `ThemePreference::System` when the settings file could not be read). All
   config windows are created before `.setup()` (`tauri app.rs:2688-2704`) and are
   `visible: false`, so this happens off-screen; the only window shown in setup is
   the first-launch onboarding at 1202-1210, after the call.
4. In `save_settings` (`main.rs:418-441`): capture the previous `theme` alongside
   `auto_check_updates` (422-426), and after `state.engine.save_settings(...)`
   succeeds, if `before_theme != settings.theme` call
   `apply_theme(&app, settings.theme)`. Mirrors the existing updater side-effect
   pattern (433-435). No new Tauri command or capability is needed.
5. Optional (only if launch-time ordering flashes): make `apply_theme` synchronous
   on the main thread via AppKit (`NSApp.setAppearance`) in `platform-macos` rather
   than the queued runtime message. Note `tauri-runtime-wry` queues app-level
   `SetTheme` as an event-loop message (`lib.rs:2659-2666,4078-4094`); placing the
   call at the top of `setup()` and before any `show()` gives it queue priority.

### Step 3 — CSS tokens (`ui/src/index.css`)

1. Replace the header comment (7-11) with the dual-theme description.
2. Move the current dark token block (70-107) into a **`.dark { … }`** rule and set
   `color-scheme: dark;` there. Add the reference light palette from §1.1 into
   **`:root`** with `color-scheme: light;` (values identical to
   `neris-auth/web/src/index.css:68-106`). Keep the `--radius: 0.75rem` in `:root`
   (shared).
3. Remove `color-scheme: dark;` from `html { … }` (lines 114-117) — the `:root` and
   `.dark` rules own `color-scheme`; leaving it on `html` would override light.
4. Keep `@custom-variant dark (&:is(.dark *));` (line 12) and keep the `.dark` class
   toggle; shadcn components have class-based `dark:` branches (§3.5).
5. Shadows: keep `--shadow-*` in `@theme inline` as variable references (e.g.
   `--shadow-lg: var(--elevation-lg);`) and define `--elevation-sm…xl` per theme in
   `:root` / `.dark`, with a stronger light set (the current black alphas 0.08–0.20
   are tuned for dark and read as nearly invisible on Sea Mist). Dark values stay
   as today (§1.1); light needs roughly: sm `0 1px 2px rgba(16,24,40,0.06)`,
   md `0 2px 8px rgba(16,24,40,0.10)`, lg `0 6px 20px rgba(16,24,40,0.14)`,
   xl `0 10px 28px rgba(16,24,40,0.18)` (tune in preview; keep tokens only).
   Alternatively, if no per-theme shadows are wanted, leave them shared as in the
   reference — but flag the light contrast in review.
6. Selection/scrollbar/`prefers-reduced-motion` rules (134-181) already use tokens
   and need no change. Keep `body.popup-page, body.hud-page { background:
   transparent; }` (165-170).
7. Optional: port `.ocean-glow` (`neris-auth/web/src/index.css:204-216`) only if a
   decorative ambient layer is wanted; it is token-driven and works in both themes.

### Step 4 — Effective class before first paint (all three pages)

1. Add `ui/public/theme.js` (Vite serves `ui/public/*` at `/` in dev and copies it to
   `dist/` in production). It mirrors the reference script but resolves from the
   system/browser media query, because the native side already forces the saved
   preference into `NSApp.appearance`:

   ```js
   (function () {
     var root = document.documentElement;
     var media = window.matchMedia("(prefers-color-scheme: dark)");
     function apply() {
       var dark = media.matches;
       root.classList.toggle("dark", dark);
       root.style.colorScheme = dark ? "dark" : "light";
       root.dataset.theme = dark ? "dark" : "light";
     }
     apply();
     if (media.addEventListener) media.addEventListener("change", apply);
     else if (media.addListener) media.addListener(apply);
   })();
   ```

   No `localStorage` read, no inline script (CSP is null today, but an external
   `/theme.js` stays CSP-friendly if one is added later). The `change` listener
   covers System mode when macOS switches appearance while the app runs.
2. In `ui/index.html`, `ui/popup.html`, `ui/hud.html` (and optionally
   `ui/preview.html`, `ui/preview-popup.html`): remove `class="dark"` from `<html>`,
   add `<meta name="color-scheme" content="light dark" />`, and add
   `<script src="/theme.js"></script>` in `<head>` **before** the module script
   (the reference pattern: `neris-auth/web/index.html:6,10`). The synchronous script
   runs before body parse/paint, so there is no light→dark flash even if the
   WebView's initial scheme differs.
3. No JS theme store is required in the app pages (unlike neris-auth's
   `useTheme`), because there is no toggle in popup/HUD and the settings UI drives
   changes through Rust. If a header theme menu is added to the main window later,
   it can render from `settings.theme` and use the Settings writer (§Step 5).

### Step 5 — Settings UI and write protocol (TS)

1. `ui/src/ipc.ts:40-55`: add `export type ThemePreference = "system" | "light" | "dark";`
   and `theme: ThemePreference` on `Settings`.
2. `ui/src/settingsWrite.ts`:
   - Add `| { kind: "theme"; theme: ThemePreference }` to `SettingsMutation`
     (24-32).
   - Add a `case "theme"` in `change()` (after `save_history`, 238) following that
     pattern: read current, no-op mirror + `notice: null` when unchanged, else
     `next = { ...current, theme: mutation.theme }`, `effects.save(next)`, return
     `{ mirror: {kind:"settings", settings: next}, notice: "Appearance set to Light." / … }`
     or `notice: null` (choose one wording; failures use `SAVE_FAILED`).
3. `ui/src/SettingsPane.tsx`: add an **Appearance** `Section` (likely first or next
   to Startup) with a 3-way control bound to `settings.theme` — System / Light /
   Dark with Lucide `MonitorIcon` / `SunIcon` / `MoonIcon` (same icons as
   `neris-auth/web/src/components/theme-menu.tsx:13-17`). Use existing shadcn
   primitives without portals where possible (Settings is in the main window, so
   `Select` or `Tabs`/button group both work; a radio-group segmented control
   is closest to macOS "Appearance"). Add a `saveTheme` handler like
   `saveHistory` (140-157): `settingsWriter.change({kind:"theme", theme})`, mirror
   via `onSettingsSaved(outcome.mirror.settings)`, show notice/problem; disable
   while `busy`. The native switch happens as a side effect of the same
   `save_settings` call in Rust (Step 2.4).
   - Optional: add a compact icon menu in `AppShell.tsx` next to the Settings/History
     buttons (75-107) for parity with neris-auth's top-right menu; not required.
4. Update fixtures/tests: add `theme: "system"` to `MOCK_SETTINGS`
   (`ui/src/preview/mockIpc.ts:20-33`), `settingsWrite.test.ts:14-28`,
   `shortcuts.test.ts:18-28`, `providerKey.test.ts:15-28`,
   `providerStatus.test.ts:20-32`. Add tests in `settingsWrite.test.ts`: choosing
   light/dark/system saves the whole object with only `theme` changed; choosing the
   current value issues no save; a failed save returns `SAVE_FAILED`. Optionally add
   a pure `resolveTheme(preference, systemDark)` helper + test if the settings
   control needs an effective label/icon.
5. Preview harness: expose a dev-only appearance toggle (light/dark/system) in
   `PreviewApp.tsx` that toggles `.dark` on `document.documentElement` (or wrap the
   preview in a query param) so both themes can be reviewed without the Tauri shell;
   replace `PopupPreview.tsx:147`'s white-alpha checkerboard with a token-driven
   hatch (`color-mix(in oklab, var(--foreground) 8%, transparent)`) so it shows in
   both themes.

### Step 6 — Popup and HUD

- No per-window theme code: they are separate WKWebViews on the same `index.css` and
  get the same `/theme.js`; `NSApp.appearance` from Step 2 governs their panels and
  their `prefers-color-scheme` simultaneously.
- Keep `transparent: true`, `body.popup-page`/`body.hud-page` transparent, and the
  rounded-card markup. Adjust visuals for light only through tokens/utilities (§5).
- If `tauri-nspanel` panels ever need to differ from the app (not planned), use
  `panel.setAppearance:` via `NSAppearance`; there is no `tauri-nspanel` API for it.

### Step 7 — Docs/tests

- Update `DESIGN.md` (Color System to both palettes + Theme Rules mirroring
  `neris-auth/DESIGN.md:134-148` adapted to `Settings.theme`; remove dark-only claims
  at 16, 227, 265; add light elevation values if Step 3.5 changes shadows).
- Update `.claude/skills/neris-ui/SKILL.md:3,35-37` (rule 1 becomes "Theme via
  tokens; `.dark` is toggled by `/theme.js`, never hard-coded on `<html>`"; add the
  no-raw-colour rule unchanged and how to test both themes).
- Amend `docs/adr/0006-tailwind-and-shadcn-for-ui.md:9` or add an ADR-0011 recording:
  dual theme, `Settings.theme` as source of truth, native `app.set_theme`, pre-paint
  `/theme.js`, popup/HUD inherit.
- Note supersession in `.scratch/ui-redesign/spec.md` / `roadmap/ui-redesign.md`
  if those remain referenced.

### Touchpoint checklist

| Area | File(s) | Change |
| --- | --- | --- |
| Model | `crates/core/src/model.rs:122-179` | `ThemePreference` enum, `theme` field + serde default, `Default`, compat test |
| Shell config | `crates/app/tauri.conf.json:23` | remove `"theme": "Dark"` |
| Shell launch/save | `crates/app/src/main.rs:418-441, 1128-1140` | `apply_theme` in setup + on `save_settings` when changed |
| CSS | `ui/src/index.css:7-12, 63-117` | light `:root`, dark `.dark`, `color-scheme` per theme, shadow tokens |
| Pre-paint script | `ui/public/theme.js` (new), `ui/index.html:2`, `ui/popup.html:2`, `ui/hud.html:2`, preview HTML | remove hard-coded `dark`, add meta + script |
| TS wire | `ui/src/ipc.ts:40-55` | `ThemePreference`, `Settings.theme` |
| Write protocol | `ui/src/settingsWrite.ts:24-32, 131-315` | `theme` mutation case |
| Settings UI | `ui/src/SettingsPane.tsx` | Appearance section + `saveTheme` |
| Fixtures/tests | `settingsWrite.test.ts`, `shortcuts.test.ts`, `providerKey.test.ts`, `providerStatus.test.ts`, `preview/mockIpc.ts`, `preview/PreviewApp.tsx`, `preview/PopupPreview.tsx:147` | add `theme`, add theme tests, dev toggle, hatch fix |
| Docs | `DESIGN.md`, `.claude/skills/neris-ui/SKILL.md`, `docs/adr/0006-*` | dual-theme rules |

---

## 5. Risks, edge cases, open questions

### 5.1 Startup ordering / one-frame flash (medium risk)

Config windows are created before `.setup()` (`tauri app.rs:2688-2704`), and
`AppHandle::set_theme` on macOS is queued as an event-loop message
(`tauri-runtime-wry lib.rs:2659-2666`). All three windows are `visible: false`, so
nothing should be visible, but the first-launch onboarding calls `window.show()`
inside `setup()` (`main.rs:1205-1210`) in the same tick as `apply_theme`. If the OS
is light and the saved theme is dark, there is a theoretical chance the queued
`SetTheme` lands after `show()` and one frame paints light. Mitigations, in order:
(a) put `apply_theme` at the very top of `setup()` (before tray, panel prep, frame
restore) so it queues before `show()`; (b) if reproducible, call
`NSApp.setAppearance` synchronously on the main thread from `setup()` through a
`platform-macos` helper (`objc2-app-kit` is already pulled in via `tauri-nspanel`);
(c) the pre-paint `/theme.js` only handles class/CSS, not native ordering.
Test this specifically with: OS Light + saved Dark on a fresh onboarding launch, and
the inverse.

### 5.2 Does WKWebView `prefers-color-scheme` follow forced `NSApp.appearance`? (verify)

Tauri only forwards theme changes to the webview on Windows (`tauri-runtime-wry
lib.rs:4239-4252`), and wry has no macOS `set_theme`; the behavior relies on AppKit:
WKWebView resolves `prefers-color-scheme` from effective appearance, and
`NSApp.appearance` sets effective appearance for all windows. This needs a real-run
check (owner launches the bundle). Fallback if it does not follow:
- Have Rust emit a custom `theme-changed` event (or expose
  `theme_effective` in `get_settings`) and have `ui/src/ipc.ts` wrap it; pages toggle
  `.dark` from that explicit value instead of `matchMedia`. The main window can read
  `settings.theme`; popup/HUD would need an initial `get_settings()` call (they already
  call IPC on mount) or a small `initialization_script` injected into the webviews
  before load. That fallback is more code and can flash; only use if native
  following fails.

### 5.3 Popup and HUD (non-activating transparent NSPanels) in light mode

- They inherit app appearance automatically; there is no per-panel theme API in
  `tauri-nspanel 2.1.1`.
- Light card is Foam White on whatever is behind the window. `border-border/40`
  (Sea Haze at 40% → almost invisible on white) and `shadow-lg` at 16–20% black
  (reference/default) may not separate the card from bright content. Recommend for
  light: solid/subtle `border-border` (or `ring-1 ring-foreground/10`) and the
  stronger light shadow token; keep dark exactly as today if desired.
- **Shadow clipping:** the transparent window is only `p-2.5` (10px) larger than
  the card (`PopupView.tsx:227`, `HudView.tsx:50,64`), while `shadow-lg` is
  `0 4px 16px` (and `shadow-xl` 24px) — in dark the shadow is nearly invisible so
  this is unnoticed; in light a hard clipped shadow edge can show. Either enlarge
  the transparent padding (and let `set_height` include it), use a tighter shadow
  for popup/HUD, or rely on border/ring + small shadow. This is the main popup/HUD
  light-mode risk.
- HUD is 52px tall (`hud.rs` `HUD_HEIGHT`); its content is a capsule with 13px
  muted text. Ensure light `--muted-foreground` (`hsl(228,16%,40%)`) on `--card`
  white meets contrast (reference reports ~6:1 muted on background).
- Over arbitrary dark/light editor content, a light popup/HUD with a thin light
  border can blend into white apps; the shadow/border fix above matters more than
  in dark mode.
- Popup/HUD have no theme control; changing the theme in Settings applies to them
  on the next show (and live if visible) because `NSApp.appearance` is app-wide and
  the pages listen to `matchMedia` changes.

### 5.4 Component-level light-mode concerns

- **Onboarding / sheets / dialogs:** `bg-black/10` overlay (`dialog.tsx:32`,
  `sheet.tsx:31`) is very faint over a light window; consider a token such as
  `bg-foreground/10` or `bg-black/20` in light (or an `--overlay` token). Dialog
  content `ring-1 ring-foreground/10` on white is faint; the light shadow token
  helps. Onboarding rows `bg-card/50` on Sea Mist (`Onboarding.tsx:129`) may read
  washed out — `bg-card` on light is cleaner.
- **Settings rows:** `bg-card/50` / `bg-card/60` (`SettingsPane.tsx:353,380`,
  `ProviderSettings.tsx:35`, `ProviderKeyRow.tsx:67`, `UpdateSettings.tsx:138`)
  sit cards at 50% opacity on the sea-mist sheet; check in light, likely should be
  `bg-card` or `bg-muted/50`.
- **Focus rings:** light `--ring` = Harbor Blue `hsl(221,80%,42%)`; the source pane
  uses `focus-within:ring-3 focus-within:ring-ring/15` (`TranslatePanes.tsx:78`)
  and the textarea is `autoFocus` (`TranslatePanes.tsx`), so the always-focused
  pane can show a noticeable blue outline in light (same issue audit already noted
  for dark). `ring-ring/15` at 15% may be weaker in light; check in preview.
- **Skeleton:** `bg-foreground/10` (`TranslatePanes.tsx:281-284`) → 10% dark ink on
  light, fine; shadcn `Skeleton` default `bg-muted` (`ui/components/ui/skeleton.tsx:7`)
  also fine.
- **Selection / scrollbars:** token-driven (`index.css:134-163`); scrollbars use
  `--border`/`--input`, which become Sea Haze/Drift Blue in light — visible on
  light backgrounds; verify thinness.
- **Generated shadcn components:** `button.tsx`, `input.tsx`, `textarea.tsx`,
  `select.tsx`, `switch.tsx`, `tabs.tsx`, `badge.tsx`, `kbd.tsx` contain `dark:`
  variants that only apply with `.dark` on an ancestor — another reason to keep
  the class mechanism. In light, the non-dark branches assume default shadcn light
  styling (e.g. `button` outline `bg-background`, `input` transparent with
  `border-input`), which matches the Ocean Mist palette reasonably; review each
  surface in preview. Dark `--accent` = Aurora Blue with white `--accent-foreground`
  remains low-contrast (~2.2:1, reference DESIGN.md:633-637); in light
  `--accent` is Tidal Tint with ink, which fixes menu hovers in light only. If
  anyone changes dark `--accent`, verify components that use `bg-accent
  text-accent-foreground`.
- **Contrast to check in light:** `text-primary` (Harbor Blue) on `--background`
  Sea Mist and on `--card` white; `text-muted-foreground` on `muted`/`card`;
  destructive on card; placeholder text; badges `bg-muted/70` with muted-foreground.
- **Hard-coded colors:** only the two `bg-black/10` overlays, the
  `PopupPreview.tsx:147` white-alpha hatch, and shadow rgba values (in `:root`
  tokens) exist outside tokens; no other raw hex/rgb in `ui/src`.

### 5.5 `prefers-reduced-motion` and theme transitions

- `index.css:172-181` already reduces all animation/transition durations to 0.01ms
  under `prefers-reduced-motion: reduce`. Do not add a `transition: background-color`
  / `color` on `html`/`body` for theme switching; token flips should be instant
  (like the reference, which has no theme transition). If a cross-fade is ever
  desired, gate it with `@media (prefers-reduced-motion: no-preference)`.

### 5.6 Per-window theme / config semantics

- `windows[].theme` in `tauri.conf.json` is per-window only on Windows; on macOS
  any window with `theme: Some(...)` calls app-wide `NSApp.setAppearance` at
  creation (`tao window.rs:571-594`). So never set `theme` on popup/HUD
  individually; one `app.set_theme` covers all. `tauri.conf.json` `theme` covers
  **only the initial window theme**, not the web page (CSS is the page's job).
- `WindowEvent::ThemeChanged` is only delivered when a window's theme is `None`
  (`app.rs:144-151`); after a programmatic `app.set_theme(Some(..))` the event does
  not fire, and `tao`'s cached window theme is refreshed by `tauri-runtime-wry`'s
  explicit push (`lib.rs:4078-4094`). In System mode, OS appearance changes emit
  `ThemeChanged` → `tauri://theme-changed`, and `matchMedia` updates the CSS
  independently; no Rust listener is needed unless we later display native-dependent
  content.
- Permissions: with Rust `app.set_theme`, `capabilities/default.json` needs no
  change. If anyone instead calls JS `getCurrentWindow().setTheme`, add
  `core:window:allow-set-theme`; for `setBackgroundColor` add both window and webview
  permissions.

### 5.7 Settings/migration edge cases

- Old `settings.json` without `theme` → `System` via `#[serde(default)]`. No schema
  version bump; `MacSettingsStore::load` still runs only `upgrade_shortcut_defaults`
  (`settings_file.rs:42-43`).
- Reset ("Reset shortcuts and language pair") preserves `theme` because
  `settings_after_reset` spreads `..current.clone()` (`shortcuts.rs:327-333`) and
  the UI copy only promises shortcuts + pair. Confirm the reset copy remains accurate.
- `save_settings` trusts the whole `Settings` object from the webview; an old UI
  build or a partial object missing `theme` would be rejected by serde (field is
  required on the wire from TS, default only applies when the JSON key is absent).
  Because `Settings` serialization always includes `theme`, this is symmetrical;
  a stale webview is not a deployment scenario since the UI is embedded.
- `complete_onboarding` saves the loaded settings with only `onboarding_seen`
  changed (`engine.rs:368-376`) — preserves `theme`.
- Tests/fixtures listed in §3.4 will fail typecheck if a `Settings` literal is
  missed; that is the safety net.

### 5.8 Open questions for the owner

1. Where should the theme control live: an **Appearance** section at the top of
   the Settings sheet (recommended, consistent with this app's form stack), a
   header icon menu like neris-auth's top-right `ThemeMenu`, or both?
2. Should light-mode shadows differ from dark (recommended for light elevation
   and popup/HUD separation), or keep the reference's single shared shadow set for
   strict parity?
3. Should the popup/HUD get extra transparent padding (e.g. 14–16px) so a light
   shadow is not clipped, or keep 10px and use a tighter shadow/border?
4. Is the light palette an exact copy of Neris Ocean Mist (§1.1), or should any
   tokens be tuned for this app's denser desktop surfaces (e.g. `--muted` on
   settings rows)?
5. Should the preview harness gain a light/dark toggle (dev-only) for review, and
   should the app's dark theme remain pixel-identical to today (recommended:
   yes — only re-home the existing dark block into `.dark`)?
