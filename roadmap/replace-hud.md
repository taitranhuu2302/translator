# 5 — Replace progress HUD

## Outcome

- A Replace that takes a moment shows what it is doing instead of looking stuck.

## Scope

- A non-activating capsule near the cursor, shown only once a Replace has run for 120 ms, naming the step: Capturing, Translating, Replacing.
- One Replace at a time, and the popup's Enter runs under the same HUD.
- The three labels live in one module, shared by the popup and the HUD.

## Not included

- A HUD for Quick Translate, or one that explains a failure; the popup's failure dialog stays as it is.
- Cancelling a Replace.

## Acceptance criteria

- A Replace that finishes inside 120 ms shows nothing.
- A second Replace, or Enter in the popup, while one runs does nothing.
- The capsule never takes focus, ignores the mouse, joins every Space including full-screen, and disappears when the Replace ends.
- `hud.html` ships as a build input and the suite passes.
