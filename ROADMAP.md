# Roadmap

<!-- roadmap:direction:start -->
## Destination

Neris is a macOS menu-bar translator for the sentence a person is already writing. It reads the
Selection in whatever app has focus, translates it in both directions of one Language Pair, can
replace it in place or read it aloud, and improves English without leaving the app — and without
an account before the first request.

## Milestones

| # | Milestone | Feature | Outcome |
| --- | --- | --- | --- |
| 1 | Translator v1 | translator-v1 | Translate the Selection without leaving the app |
| 2 | Architecture deepening | architecture-deepening | Every rule has one home |
| 3 | UI redesign — one Neris design system | ui-redesign | Every surface looks designed |
| 4 | Rename to Neris | neris-rename | One name, everywhere a person can see it |
| 5 | Replace progress HUD | replace-hud | A slow Replace shows the step it is on |
| 6 | Auto-detected direction | auto-detect-direction | Every result shows which way it went |
| 7 | Release pipeline and in-app updates | release-pipeline | A tag ships, and installed copies update |
| 8 | Windows build and installer | windows-build | Every release carries a Windows installer |
| 9 | Windows port | windows-port | Neris runs on Windows |
| 10 | UI refine — dual theme and native launch | ui-refine | Light or dark appearance, and the window opens at launch |
| 11 | More languages in the pair | language-pair | Japanese, Korean, Chinese and Thai join the Language Pair |

## Out of scope

- Linux.
- App Store distribution, notarisation and a Developer ID.
- Beta channels, delta updates and rollback.
- On-device or offline models; OCR or screenshot translation.
- Syncing history or settings between machines.
- Latin languages beyond English and Vietnamese, until detection can tell them apart.
- A dark-only product: themes follow the Mac by default (see M10).
<!-- roadmap:direction:end -->

<!-- roadmap:status:start -->

## Execution Status

### Current Work

| Field | Value |
| --- | --- |
| **Milestone** | M10 — UI refine — dual theme and native launch |
| **Status** | ACTIVE |
| **Ticket** | — (implementation landed; manual checks open) |
| **Next action** | Owner walks `ui-refine/checks/01-theme-and-surfaces-manual.md` on the signed bundle, then cuts a release carrying M10 and M11 |

**Ticket:** `.scratch/ui-refine/checks/01-theme-and-surfaces-manual.md`

### Milestone Progress

| Milestone | Status | Progress |
| --- | --- | --- |
| M1 — Translator v1 | DONE | 10/10 |
| M2 — Architecture deepening | DONE | 12/12 |
| M3 — UI redesign — one Neris design system | DONE | 7/7 |
| M4 — Rename to Neris | DONE | 3/3 |
| M5 — Replace progress HUD | DONE | 1/1 |
| M6 — Auto-detected direction | DONE | 5/5 |
| M7 — Release pipeline and in-app updates | DONE | 6/6 |
| M8 — Windows build and installer | ACTIVE | 3/4 · 04 ready-for-human |
| M9 — Windows port | ACTIVE | 0/1 |
| M10 — UI refine — dual theme and native launch | ACTIVE | 3/3 · manual checks pending |
| M11 — More languages in the pair | ACTIVE | code complete · unreleased |
<!-- roadmap:status:end -->
