# 9 — Windows port

## Outcome

- Neris runs on Windows on the same core, with no macOS code compiled.

## Scope

- A fourth crate, `platform-windows`, owning Win32, UI Automation, the Credential Manager, SAPI and the registry.
- The same ports `platform-macos` implements; `core` is not edited.
- Capture, speech, credentials, clipboard, bundle path and pointer behind real non-macOS branches.

## Not included

- Linux.
- An MSI or an admin-rights install; the per-user NSIS installer is the update path.
- Authenticode signing at first release.

## Acceptance criteria

- `core` compiles unchanged on Windows and its tests pass there.
- The app launches from the installer, and the shortcuts read, translate and replace inside a native Windows app.
- No `#[cfg(not(target_os = "macos"))]` fallback on a used path still fails by design.
