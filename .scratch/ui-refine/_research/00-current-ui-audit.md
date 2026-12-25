# Current UI audit — evidence from code and preview harness

Tools: preview harness on `http://localhost:1420/preview.html` (Vite dev server, scenes
`translate-done`, `translate-empty`, `translate-failure`, `improve-done`, `settings`,
`history-list`, `onboarding`) and `preview-popup.html`. Code references are line numbers at
the time of this audit (2026-12-26).

## 1. What the owner said

Dislikes, in their words (chosen from a list, plus free-text):

- looks generic / like default shadcn
- layout & space
- typography & small details
- does not feel native macOS
- popup / HUD / onboarding / settings need work

Wants: "thêm light mode theme tương tự `~/Desktop/neris-auth`, có thể tham khảo dự án này" —
add a light theme modelled on the sibling `neris-auth` project. Reference style otherwise
open; deliverable is a report + concrete recommendations.

## 2. Observations by surface

### 2.1 Tokens and palette (`ui/src/index.css`)

- Dark-only is hard-wired: `@custom-variant dark (&:is(.dark *))` (line 12), `color-scheme:
  dark` on `html` (line 115), and every HTML entry point (`ui/index.html`, `ui/popup.html`,
  `ui/hud.html`, `ui/preview.html`) hard-codes `<html class="dark">`. There is no light
  palette and no `theme` preference.
- All surfaces sit in one narrow blue hue band (220–236°) with similar lightness:
  `--background` 12%, `--card` 18%, `--popover`/`--secondary` 26%, `--border` 26%.
  The steps are small and the only contrast between layers is ~6–8% lightness.
- `--popover` and `--secondary` are the *same* value (`hsl(231, 19%, 26%)`), so a dropdown
  and a secondary button are indistinguishable surfaces.
- `--foreground` `hsl(228, 70%, 88%)` vs `--muted-foreground` `hsl(228, 28%, 73%)`: both
  are light and close together, so secondary text reads almost as loud as content; the
  hierarchy rests on font-size and uppercase tracking alone.
- In dark, `--accent` equals `--primary` (Aurora Blue) with white `--accent-foreground` —
  shadcn's menu-hover (`bg-accent text-accent-foreground`) becomes a saturated blue bar,
  versus the sibling repo's dark accent which is also Aurora Blue, but its *light* accent is
  a soft Tidal Tint with ink foreground. The light theme can fix this; the dark one inherits it.
- `--ring` equals `--primary` and is used at `ring-3 ring-ring/15` plus a border colour
  change on the whole Source pane (`TranslatePanes.tsx:78`). Because the textarea is
  `autoFocus` (line 114), the app opens with a large glowing outline around the entire
  left card. It reads as a focused web form field, not a writing surface.
- Shadows are bespoke fixed dark values (`index.css:63-66`, 8–20% black). They will be too
  weak on a light background and need per-theme tokens.

### 2.2 Typography and micro-details

- Many one-off sizes outside the Tailwind type scale: `text-[0.625rem]` (10px badges,
  `TranslatePanes.tsx:85,138`), `text-[0.6875rem]` (11px labels/meta/hints across
  `AppShell.tsx:115,120`, `PopupView.tsx:232,236,281`, `HudView.tsx:64`,
  `SettingsPane.tsx:486`), `text-[0.8125rem]` (13px HUD), `text-[0.9375rem]` (15px body).
  The scale has no 10/11/13/15 steps, so every component reaches for arbitrary values.
- Almost every small label is uppercase + `tracking-[0.08em]`/`[0.09em]` in the same muted
  colour: SOURCE, TRANSLATION, CORRECTED, BETTER, QUICK TRANSLATE, and every Settings
  section heading. Uppercase is doing the work that weight, size and colour should do, so
  the whole app has one texture.
- The app has no visible name or header inside the window; identity appears only as a mark
  in Settings and Onboarding. The window reads as anonymous.
- Inter Variable is bundled with the Vietnamese subset (a hard requirement); nothing in the
  audit argues against keeping it.

### 2.3 Translate Window shell (`AppShell.tsx`, `TranslatePanes.tsx`)

- 48px toolbar: traffic-light inset (`pl-[78px]`), a shadcn `Tabs` pill for Translate /
  Improve, two ghost icon buttons (History, Settings), and a 36px footer listing two
  shortcuts. The pill segmented control is the most recognisable shadcn-default element on
  screen.
- Two identical bordered cards (`rounded-xl border border-border/70 bg-card shadow-sm`,
  12px radius) fill all remaining height at 16px gutter. With one sentence of content each
  pane is ~700–800px tall and mostly empty. The layout reads as two boxes rather than one
  workspace.
- The Source card contains the action button (`Translate` / `Improve`, bottom-left) while
  the result card puts `Swap` / `Copy` in its header. Two cards same shape, different job
  regions; the primary action sits under the input, not between input and output.
- Result header repeats the direction pill: Source header shows "English → Vietnamese" and
  "159 characters"; result header shows "English → Vietnamese · Azure". The same information
  is shown twice, in identical muted pills, with a third pill for the character count. No
  pill is allowed to be more important than another.
- Empty state (right pane) is a small centred icon + two lines in the middle of a very large
  empty card; the left pane shows a placeholder sentence. `EmptyState` is shared with
  History, which is good for consistency.
- Failure state is a framed `Alert` inside the result pane, left-aligned at the top; it
  leaves the rest of the tall card empty.
- Footer repeats shortcut hints that onboarding also teaches and the placeholder sentence
  also names.

### 2.4 Settings sheet (`SettingsSheet.tsx`, `SettingsPane.tsx`)

- 440px right sheet, one long scroll: Language Pair, Startup, History, Shortcuts,
  Providers, Updates, Reset — 8 sections at `gap-7`, each with an 11px uppercase heading.
- Controls are mostly stacked cards with borders (`rounded-lg border border-border/60
  bg-card/50` for each shortcut row, provider rows), i.e. boxes inside a box.
- Focused `Select` shows a thick bright blue ring (visible in the settings screenshot).
- No Appearance/Theme setting exists yet (this is the new requirement).
- Compared with macOS Settings, there is no pane navigation/sidebar; density is high and
  the sheet is long. It works but reads as a shadcn form stack.

### 2.5 History sheet

- 400px right sheet: search field, then a divider list of rows with a tiny outline Badge
  (10px), relative time (11px), source (14px), result (12px). Clean, but flat; no date
  grouping, no provider shown, mode only as a tiny badge. Same grey-blue as everything else.

### 2.6 Onboarding (`Onboarding.tsx`)

- `Dialog` ~448px: 40px mark, title, description, 4 shortcut rows (Kbd + name + one-line
  description), an accessibility card, and a "Got it" footer button. Reads like a form; no
  visual welcome, no theme choice.

### 2.7 Quick Translate popup (`PopupView.tsx`)

- Transparent window, `p-2.5` outer padding (10px), card `rounded-lg border border-border/40
  bg-card shadow-lg` (12px radius, shadow 0 4px 16px 16% black), header 36px with 11px
  uppercase "QUICK TRANSLATE" + meta, source 12px 2-line clamp, answer 15px, footer 32px
  with "Enter replaces · Esc dismisses" + Copy ghost button.
- Real app: 420px wide, height clamped 120–320 from measured content.
- It reads as a miniature copy of the main window (same header/footer/caps/meta), not a
  floating card that belongs to the cursor. On dark apps the shadow is nearly invisible;
  the 1px `/40` border is the only edge.
- The preview harness (`preview-popup.html`): after switching scenes, the card's reported
  height goes back to 0 and the window sticks at 420×120 with the answer clipped (DOM had
  the answer paragraph, the screenshot did not; the label showed `card reports —`). Worth
  fixing before this harness is used to approve popup states.

### 2.8 Replace HUD (`HudView.tsx`)

- Capsule: `rounded-lg border border-border/40 bg-card px-3 py-1.5 shadow-lg`, 13px muted
  text + spinner. Simple and fine; needs light-mode elevation and contrast over arbitrary
  backgrounds.

### 2.9 States (`EmptyState.tsx`, `NoticeView.tsx`)

- `EmptyState`: 20px line icon at 1.5 stroke, muted/70, title 14px, detail 12px.
- `NoticeView`: all causes except error/ok use the same neutral card
  (`border-border/70 bg-card/60`); icon choice differs but colour does not, so a missing
  Accessibility grant and a provider key problem look identical beyond the icon.
- Skeleton: four bars at `bg-foreground/10`.

## 3. Harness and process facts

- `npm test` is vitest on pure-logic modules (`*.test.ts`), no DOM/visual tests; styling
  cannot break tests. Design must be checked in the preview harness and by the owner in the
  signed bundle (repo convention: agent builds, owner launches).
- Preview scripts are dev-only: `preview.html`, `preview-popup.html`; the production build
  inputs are `index.html`, `popup.html`, `hud.html` (`ui/vite.config.ts`).
- Project skill `.claude/skills/neris-ui/SKILL.md` currently mandates dark-only and "no
  theme toggle"; `DESIGN.md` also says dark-only. Both would need updating for a light theme.
- `MOCK_SETTINGS` (`ui/src/preview/mockIpc.ts`) lists the current `Settings` fields; a new
  `theme` field has to be added there and to the real settings model.
