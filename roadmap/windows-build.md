# 8 — Windows build and installer

## Outcome

- Every release carries a Windows installer built from the same tag.

## Scope

- `crates/app` compiles on Windows, with the two unsupported modules behind `cfg`.
- `.github/actions/build-windows-installer` as the one recipe, used by a manual dispatch and by the tag release.
- A per-user, 64-bit NSIS installer that needs no UAC prompt.

## Not included

- Making the app work on Windows; capture and speech arrive with the port.
- An MSI, and Authenticode signing at first release.

## Acceptance criteria

- `cargo build -p translator-app` succeeds on `windows-latest` with no shims beyond the two unsupported modules.
- A manual dispatch leaves `Neris_<version>_x64-setup.exe` as a workflow artifact.
- A tag attaches that installer to the release beside the macOS build.
- Installing, launching and uninstalling is verified by hand on a real Windows machine.
