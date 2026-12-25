# 6 — Auto-detected direction, made visible

## Outcome

- Every translation says which way it went, so a wrong guess looks like a guess.

## Scope

- A `Translation` carries the source language it was translated from; every surface shows `Vietnamese → English` in the same words.
- Swap reverses the recorded Direction instead of guessing again.
- Editing the Source clears the window's explicit Direction, so the next Translate detects afresh.
- Settings describes the pair as bidirectional.

## Not included

- Detecting unaccented Vietnamese, or any language identification beyond the current heuristic.
- A third language in the Language Pair.
- Re-detecting as the user types; the Source label is the only part of that built afterwards.

## Acceptance criteria

- The Translate Window, the Quick Translate popup and history all show the Direction of the result.
- After Swap, the next translation goes the reversed way.
- Editing the Source after a Swap re-detects rather than keeping the reversed direction.
