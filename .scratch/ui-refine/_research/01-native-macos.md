# 01 — Native macOS feel and refined desktop-utility design

**Scope.** Primary-source research for the Neris UI refinement (December 2026). Apple's HIG now reflects macOS 26 Tahoe / Liquid Glass, not the macOS 14–15 era Neris was first styled against. Claims are linked inline; Apple publishes few hard pixel metrics for macOS chrome, so gaps are stated and the one community measurement is labelled. **Synthesis** marks my judgement.

---

## 1. What the current Apple HIG specifies

### 1.1 Two layers

Liquid Glass is a **functional layer** for controls and navigation floating above content; Apple says not to use it in the content layer and to strip custom backgrounds from bars and controls ([Materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass)). On macOS, toolbar items sit on glass: AppKit groups multiple toolbar buttons onto one glass piece and gives different control types (segmented controls, search) their own; titles and status text should not get glass ([WWDC25 310](https://developer.apple.com/videos/play/wwdc2025/310/)). Hierarchy comes from layout and grouping, not decoration: never group symbols with text in one container, and keep the primary action separate and tinted ([WWDC25 356](https://developer.apple.com/videos/play/wwdc2025/356/)). Where bars overlap scrolling content, a scroll edge effect (soft fade by default, harder mostly on macOS) replaces hard dividers ([WWDC25 356](https://developer.apple.com/videos/play/wwdc2025/356/), [HIG Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views)). **Synthesis:** the `border-b` under every pane header and `border-t` above every pane footer are exactly those hard dividers; spacing and surface tone should replace most of them.

### 1.2 Geometry

Apple defines three shapes: **fixed** radius, **capsule** (radius = half the height), and **concentric** (child radius = parent radius − padding). Capsules are for standout actions; on macOS, mini, small and medium controls stay rounded rectangles, while large and the new extra-large size are capsules ([WWDC25 356](https://developer.apple.com/videos/play/wwdc2025/356/)). Window radii grew and now scale with the toolbar; titlebar-only windows keep a smaller radius. Apple gives no numbers; a community reverse-engineering project measures macOS 26 at **26 pt** for unified-toolbar windows, **16 pt** for titlebar-only windows, and **26 pt** for sheets and alerts ([mac-window-corners](https://github.com/mansarip/mac-window-corners/blob/main/macos-tahoe-window-corner-radius.md), community measurement, not Apple). Tahoe adds an extra-large control size, makes mini/small/medium controls slightly taller, and says to avoid hard-coded heights; `prefersCompactControlSizeMetrics` exists for dense inspectors and popovers ([WWDC25 310](https://developer.apple.com/videos/play/wwdc2025/310/)). Lists and forms gained larger rows and padding, and **section headers now use title-style capitalization, not all caps** ([Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass)).

### 1.3 Toolbars and items

[HIG Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) gives the operating rules:

- **Zones:** leading = navigation, sidebar toggle, view title; center = common controls; trailing = always-visible items (inspectors, search, More) and the primary action.
- **Grouping:** group by function and frequency, at most **three groups**; never put a text-labeled action beside a symbol action without separation.
- **Items:** no bezel on macOS; prefer symbols; hover shows a tooltip ([HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)). Use **one** prominent, tinted action on the trailing side. In Tahoe, prominent items tint their glass with the accent; non-interactive status text drops the glass ([WWDC25 310](https://developer.apple.com/videos/play/wwdc2025/310/)).
- **Titles and reach:** keep titles short (Apple says under 15 characters), never the app name; every toolbar item should also be a menu-bar command.

### 1.4 Windows, materials, HUDs, panels, sheets, popovers

- **Windows:** inactive windows lose vibrancy and recede. A bottom bar carries only a little non-critical information, never critical actions, because the bottom edge can be moved off-screen ([HIG Windows](https://developer.apple.com/design/human-interface-guidelines/windows)).
- **Materials:** macOS defines semantic materials such as `sidebar`, `menu`, `popover`, `sheet`, `hudWindow` and `titlebar` ([NSVisualEffectView.Material](https://developer.apple.com/documentation/appkit/nsvisualeffectview/material-swift.enum)). Liquid Glass has a *regular* variant for text-heavy surfaces and a *clear* variant for rich backgrounds; over bright content Apple suggests a **35% dark dimming layer** ([HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials)).
- **HUD panels:** dark, translucent, small, colour-restrained, and only for content a standard panel would obscure ([HIG Panels](https://developer.apple.com/design/human-interface-guidelines/panels)).
- **Sheets:** always modal on macOS — a rounded card over a dimmed parent, while other apps' windows stay usable; never stacked; Done pairs with Cancel. For repeated input-and-observe work, use a panel ([HIG Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)).
- **Popovers:** only as large as their content, pointing at their source, one at a time, nothing on top, never for warnings ([HIG Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)).

### 1.5 Typography

SF Pro is the macOS system font; macOS has **no Dynamic Type**; the minimum is **13 pt** default and **10 pt** minimum; avoid light weights ([HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography)). The built-in macOS ramp, same source:

| Style | Weight | Size / line height (pt) |
| --- | --- | --- |
| Large Title | Regular | 26 / 32 |
| Title 2 | Regular | 17 / 22 |
| Title 3 | Regular | 15 / 20 |
| Headline | Bold | 13 / 16 |
| Body | Regular | 13 / 16 |
| Callout | Regular | 12 / 15 |
| Subheadline | Regular | 11 / 14 |
| Footnote | Regular | 10 / 13 |

Tracking is size-specific: 12 pt 0, 13 pt −0.08 pt, 15 pt −0.23 pt, 16 pt −0.31 pt, 17 pt −0.43 pt, 22 pt −0.26 pt, 26 pt +0.22 pt ([HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography)). Tahoe made key moments such as alerts and onboarding **bolder and left-aligned** ([WWDC25 356](https://developer.apple.com/videos/play/wwdc2025/356/)).

### 1.6 Controls, contrast, settings, motion, feedback

- **Targets:** default **28×28 pt**, minimum **20×20 pt**; about **12 pt** padding around bezeled controls, **24 pt** around borderless ones ([HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)).
- **Contrast:** **4.5:1** up to 17 pt, **3:1** for 18 pt or bold; in Dark Mode never below 4.5:1 and aim for **7:1**, especially small text ([Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)). Every colour needs light, dark and Increased Contrast variants; colour never carries meaning alone ([HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)).
- **Accent:** colour sits on the background of a prominent button, not its label; one or two prominent buttons per view. Tahoe's `tintProminence` (none/secondary/primary) lets a destructive red hint at lower prominence without outranking the default button ([HIG Color](https://developer.apple.com/design/human-interface-guidelines/color), [WWDC25 310](https://developer.apple.com/videos/play/wwdc2025/310/)).
- **Segmented controls:** 2–7 equal-width segments, nouns, text or symbols but not both; for switching views in a toolbar or inspector ([HIG Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)).
- **Search:** trailing toolbar, or top of a sidebar when filtering a list; with a clear button ([HIG Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields)).
- **Settings:** general, infrequently changed settings live in settings, task-specific ones in context. Open with ⌘, and **avoid Settings buttons in a window's toolbar**; a settings window has a non-customisable toolbar, always shows the active pane and restores the last one ([HIG Settings](https://developer.apple.com/design/human-interface-guidelines/settings)).
- **Motion:** brief, precise, purposeful; nothing extra on repeated interactions; cancellable; respect Reduce Motion. HIG gives no duration values ([HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion)).
- **Feedback:** match interruption to significance; alerts only for critical, actionable information, never ordinary status or startup; inline indicators for things like an unavailable server ([Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts), [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)). Spinners suit buttons and constrained spaces and need no label ([Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)).
- **Onboarding:** fast, optional, interactive; defer nonessential setup; ask for permissions in context with the reason; never repeat a skipped tutorial ([HIG Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)).

---

## 2. Category patterns

Apple's own Translate on Mac is selection-first: select text, Control-click, Translate, then Copy Translation, Replace with Translation, or Play ([Apple Support](https://support.apple.com/guide/mac-help/mchldd8b3c15/mac)). Spotlight in Tahoe turns the search field into an action surface with quick keys, app actions and searchable menu-bar items, under a fully transparent menu bar ([Apple Newsroom](https://www.apple.com/newsroom/2025/06/macos-tahoe-26-makes-the-mac-more-capable-productive-and-intelligent-than-ever/)). Menu-bar extras use a system-tinted template glyph in a **24 pt** menu bar; clicking opens a menu, not a popover, unless the functionality is too complex for one ([HIG The menu bar](https://developer.apple.com/design/human-interface-guidelines/the-menu-bar)).

**Synthesis:** Neris fits this category when the popup is a content-sized, keyboard-complete card anchored to the selection, the HUD is a small dark translucent monochrome capsule ([HIG Panels](https://developer.apple.com/design/human-interface-guidelines/panels)), and the Translate Window is the one durable workspace.

---

## 3. Why default shadcn/Tailwind reads generic

**The defaults.** shadcn's neutral theme sets `--radius: 0.625rem` (10 px), deriving 6/8/10/14/18/22/26 px radii. Its dark palette is pure gray: `background` `oklch(0.145 0 0)`, `card` and `popover` both `0.205`, `primary` `0.922`, `border` white/10%, `ring` gray ([shadcn Theming](https://ui.shadcn.com/docs/theming)). Tailwind Preflight strips margins, borders, heading and list styles, so no type hierarchy exists by default ([Tailwind Preflight](https://tailwindcss.com/docs/preflight)).

**What a WebView app does about it.** Raycast's team names the tells it removes: `cursor: pointer` on controls; hover highlights on most controls (macOS buttons and list rows don't do this); settings as a modal or side panel rather than a separate window; popovers and tooltips as DOM elements clipped at window edges; flicker on view changes. It renders popovers as native windows and adopted Liquid Glass on Tahoe ([Raycast blog](https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast)).

**Synthesis:** generic comes from using the defaults literally — one hairline and radius on every surface, the same gray for window, card, popover and hover, a near-neutral accent, browser-scale untracked type, pointer cursors and hover everywhere, identical styling for controls of different rank. Craft apps separate surfaces by lightness and elevation rather than outlines, nest radii concentrically, spend one accent on one primary action, use a native type ramp with optical tracking, show hover and motion only where they explain state, and give keyboard focus the same weight as hover.

---

## 4. Surface-by-surface takeaways

**Shell** (`AppShell.tsx`). A 48 px toolbar with a 78 px traffic-light inset, a pill tab switch, two ghost icon buttons, and a 36 px footer of key hints. The footer duplicates the source pane's "Enter translates" hint — removable chrome. A Settings toolbar icon contradicts HIG Settings, and a sheet is not its settings archetype.

**Panes** (`TranslatePanes.tsx`). Two identical ≈16.8 px `rounded-xl` cards, each with 1 px border, `shadow-sm`, bordered 40 px header and footer, 11 px all-caps labels at 0.08 em tracking, and 15 px text at 1.625 line height. All-caps labels contradict Tahoe's title-style headers; 15 px text should carry −0.23 pt tracking; in-window card shadows are not an Apple pattern; and styling input and result identically discards the strongest hierarchy cue on screen.

**Quick Translate** (`PopupView.tsx`). A 420 px, 12 px-radius, 1 px-bordered `bg-card` with `shadow-lg`, a 36 px all-caps header and a 32 px footer. Auto-height already satisfies "only as big as its content". What is missing is elevation craft: a 12 px radius with one soft shadow reads web-flat, and header/footer hairlines box the card into a small dialog.

**Replace HUD** (`HudView.tsx`). A bordered, card-coloured, 12 px-radius strip with muted 13 px text: a miniature dialog, not a HUD. It should be darker, translucent, capsule-shaped and nearly colourless.

**History** (`HistorySheet.tsx`). A 400 px right sheet with row borders, badges, two-line previews and a search field without a clear button. It should read clearly as either a modal sheet or a lighter inspector-style panel, with standard search affordances and larger, quieter rows.

**Settings** (`SettingsSheet.tsx`, `SettingsPane.tsx`). A 440 px scrolling form with five sections at `gap-7`: the furthest surface from macOS convention. It should become a real Settings window or adopt grouped inset-form styling.

**Onboarding** (`Onboarding.tsx`). A Dialog with a shortcut list, bordered permission card and "Got it". It should be left-aligned, bolder in its headline, teach the shortcut rows directly, and make the permission ask one inline step.

**States** (`EmptyState.tsx`, `NoticeView.tsx`, panes). Centered empty states, 14 px skeleton bars, and tinted `Alert` boxes for failures. Inline failures should be compact rows, not alerts; spinners belong in the button that started the work; skeletons should match final text metrics.

---

## 5. Concrete recommendations for Neris

**P0 — tokens and type (all surfaces)**

1. **Install a macOS type ramp.** 26/32 semibold for onboarding titles; 17/22 semibold for sheet titles; 15/20 for pane headings; 13/16 for body and controls; 12/15 for helpers; 11/14 for footnotes. Replace uppercase 11 px overlines with title-case 12/15 semibold. If Inter stays, apply SF-equivalent tracking (−0.08 pt at 13 px, −0.23 at 15 px, −0.31 at 16 px, −0.26 at 22 px) and reserve `leading-relaxed` for translation text.
2. **Three surface tiers.** Window background → content panes (one tonal step, separators not outlines, **no shadow**) → floating surfaces (popup, HUD, sheets: shadow, top highlight, larger radius).
3. **Concentric radii on a 4 px grid.** Floating cards 16 px, in-window cards 12 px, controls 8 px, chips 6 px; child radius = parent radius − padding. Spacing steps 4/8/12/16/24/32.
4. **One accent, one primary per view.** Tint only the primary action, selected segment, focus ring and live status; no tinted hovers by default. Check every coloured pair for 4.5:1 in both themes and under Increased Contrast.
5. **Remove web tells.** No `cursor: pointer` on buttons; hover fill only on icon buttons and list rows (~5%), never on ordinary text buttons; visible focus ring everywhere.

**P1 — surfaces**

6. **Shell:** delete the global footer or reduce it to a 24–28 px status line; keep the mode switch as an equal-width segmented control; put Settings in the menu, or in its own ⌘, window if behaviour allows.
7. **Panes:** make the result dominant — higher tone, no footer; Swap/Copy as 28 px icon buttons in its header with tooltips; provider and direction as plain 12 px secondary text, not pills. Keep Translate/Improve the only tinted button, trailing the source pane. Replace full-width header/footer rules with inset dividers or spacing.
8. **Quick Translate:** 16 px radius, 12 px padding, 32 px header/footer; 13 px source, 15/22 answer; a two-layer shadow (tight contact plus wide, soft key shadow) and a 1 px inner top highlight; title-case caption for title · direction · provider. Blur only as an enhancement with an opaque fallback under reduced transparency.
9. **HUD:** capsule shape, dark translucent HUD fill (~85% black plus blur), no border, 12 px medium near-white text, 12 px spinner, unchanged 120 ms grace.
10. **History:** 32 px search field with a trailing clear button; 48–56 px rows with an 8 px selection fill instead of row borders; date-group headers in 12/15 semibold title case; 13/16 source and 12/15 preview.
11. **Settings:** grouped inset forms — 12/15 semibold title-case section headers, 12/15 helpers, 13 px labels leading and 28 pt controls trailing, 8 px group radius, 12 px padding; widen to ~460–480 px if it stays a sheet.
12. **Onboarding:** left-aligned; 26/32 semibold title; 13/16 body; shortcuts as key column plus description column; one inline permission row; trailing primary "Got it".
13. **States:** empty panes show a left-aligned 12/15 next-step hint with the key glyph inline; loading shows a 13 px button spinner plus three skeleton lines at final text height; failures are inline rows (16 px icon, 13/16 title, 12/15 detail, outline action). Reserve boxed alerts for destructive confirmation.

**P2 — motion and finish**

14. **Motion:** 120–160 ms ease-out for control states; 180–220 ms fade plus 1–2% scale for floating surfaces; no bounce on repeat opens; no height animation in the popup; opacity-only or instant under Reduce Motion. (My proposal; HIG sets no values.)
15. **Icons:** 16 px Lucide at 1.75–2 stroke inside 28×28 targets, optically aligned to adjacent 13 px text; tooltips on every icon-only button.

---

## 6. Open questions for the owner

1. **Baseline:** Tahoe's floating-glass language, or a quieter, solid macOS 14+ look? This sets how far translucency, edge fades and capsules go.
2. **Light theme:** follow the system or offer an in-app toggle? HIG discourages app-specific appearance settings and expects both modes plus Increased Contrast to be checked.
3. **Surface structure:** may Settings become a real window (⌘,) and History an inspector-style panel instead of sheets?
4. **Translucency budget:** how much vibrancy in the transparent popup/HUD on WKWebView, given reduced-transparency fallbacks and arbitrary backgrounds?
5. **Typeface:** keep Inter (bundled, Vietnamese-safe) with Apple-adjusted tracking, or switch to SF Pro via `-apple-system`?
6. **Footer:** keep a persistent shortcut footer, or let shortcut hints live only in panes, menus and onboarding?
