# 2 — Architecture deepening

## Outcome

- Every rule has one home, so changing it means changing one module.

## Scope

- `core` owns failure and emptiness: one provider-failure table for every rung, and one blank rule at the engine's door.
- `app` owns its workflows: start-at-login, Replace and shortcut rebinding run over ports, testable without an `AppHandle`.
- The UI owns one owner per rule: answer freshness, capture wording, the settings write protocol and the provider key row.

## Not included

- Re-litigating the crate split, the provider ladder, packaging or the panel (ADR-0001, 0003, 0004, 0005).
- Any behaviour change: no new shortcut or provider, no change to which provider answers first or to the Improve output.
- Branch and `target/` housekeeping.

## Acceptance criteria

- Each of the ten deepenings has exactly one implementation, and the copies it replaced are gone.
- The workflows that can actually fail are covered by tests that run without a window.
- The full suite passes with no change in behaviour.
