# 3 — UI redesign — one Neris design system

## Outcome

- Every surface looks like one product, in the ocean palette, in the dark.

## Scope

- Tailwind CSS v4 and shadcn/ui as the foundation, with `DESIGN.md`'s palette expressed as the token layer in HSL.
- One radius scale, one spacing scale, Inter and JetBrains Mono, focus-visible states and motion that honours `prefers-reduced-motion`.
- A unified toolbar and five surfaces sharing one vocabulary.

## Not included

- Any behaviour change: no new feature, shortcut, settings key or data migration.
- A light theme, a theme toggle, or following the system appearance.
- `DESIGN.md`'s sidebar, overlay-window and chart sections.

## Acceptance criteria

- No ad-hoc radius, spacing or colour value remains; every surface draws from the token layer.
- The window has a minimum size that keeps the working area usable.
- Every interactive element has a visible focus state, a hover state and a reduced-motion path.
- The suite still passes, and no logic module named in the spec is rewritten.
