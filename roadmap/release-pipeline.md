# 7 — Release pipeline and in-app updates

## Outcome

- A tag produces a release, and installed copies update themselves.

## Scope

- CI on every push and pull request: the macOS suite, `cargo fmt --check`, and a Windows job.
- A tag-driven workflow that builds, signs and publishes both platforms from the same commit.
- Self-signed distribution with an in-app update from `latest.json`.

## Not included

- Notarisation and a Developer ID; ADR-0009 keeps that swap for later.
- Beta channels; `latest.json` carries one stable version.
- Delta updates, rollback to the previous version and an in-app changelog.
- The Windows port itself.

## Acceptance criteria

- A failing test fails CI on a pull request.
- Pushing a tag publishes the macOS build and the Windows installer with no hand step.
- An installed build sees a new version and updates in place, without a reinstall.
