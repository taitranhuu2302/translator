# Open the Translate Window at launch, by preference, with a Dock icon while it is open

Neris is a menu-bar app: `LSUIElement` is true in `Info.plist`, the shell starts with
`ActivationPolicy::Accessory`, and after onboarding it showed only a menu-bar item. The
first launch opened the Translate Window because onboarding needed somewhere to render;
every later launch stayed silent until the user found the menu-bar icon or pressed `⌥⇧E`.
The owner hit that silence: running the app from Finder looked like nothing happened, and
there was no Dock icon to click.

**Decision.** Add `Settings.open_window_at_launch`, a boolean defaulting to `true`, owned
by the same `settings.json` document as the other preferences. When it is on (or on the
first launch, where onboarding has to show), `setup()` calls `show_main_window`, which
shows and focuses the Translate Window. Turning it off leaves the app in the menu bar
until a shortcut or the tray menu asks for the window. Existing settings files load as
`true` through `#[serde(default = "...")]`.

While the window is open, the app shows a Dock icon: `show_main_window` calls
`app.set_dock_visibility(true)` before showing, and the window's close handler
(`CloseRequested` → hide, already in place for frame saving) calls
`app.set_dock_visibility(false)` so the app returns to a menu-bar-only presence. This uses
tao's `TransformProcessType` helper (Foreground ↔ UIElement); `Info.plist` keeps
`LSUIElement` true and the packaging check in `scripts/package.sh` is unchanged, because
the Dock presence is a runtime state, not a second bundle identity. Therefore the app is
still absent from the Dock and ⌘Tab until the user opens it, appears there while its
window is visible, and leaves again when the window is closed.

**Consequences.** The Settings → Startup group gains a second switch, "Open Translate
Window at launch", backed by a `open_window_at_launch` mutation in `settingsWrite` and the
matching Rust field. `open_translate_window` and the startup path now share one
`show_main_window` helper, and the window's close handler calls `hide_main_window`. The
first-launch onboarding still opens the window regardless of the preference. There is no
single-instance guard; launching the app again while it is already running is the
existing behaviour and not changed here. The Dock icon follows the existing app icon;
the tray template is unaffected.
