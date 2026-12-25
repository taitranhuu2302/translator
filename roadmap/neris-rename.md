# 4 — Rename to Neris

## Outcome

- The app has one name everywhere a person can see it.

## Scope

- Bundle identifier `com.taitran.neris`, version 0.2.0, and a one-time migration that carries settings, history and Keychain items across.
- The name in the window title, the menu bar tooltip, the Quit item, the Accessibility prompt and the onboarding copy.
- The mark as the bundle icon, the menu bar item and the in-app header.

## Not included

- Notarisation, distribution or auto-update.
- Renaming crates, the binary or the repository.

## Acceptance criteria

- No user-visible surface still says "Translator".
- An upgrade from the previous identifier keeps settings, history and provider keys.
- The icon appears in all three places, and `scripts/check-identity.sh` passes.
