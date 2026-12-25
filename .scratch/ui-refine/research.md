# Research — Refine giao diện Neris (dual theme + native feel)

> Bản nghiên cứu trước khi sửa code. Phần triển khai đã land: xem
> `docs/adr/0011-dual-theme-and-native-appearance.md`, `docs/adr/0012-open-window-at-launch-and-dock-icon.md`
> và `checks/01-theme-and-surfaces-manual.md`.

Ngày: 2026-12-26. Phạm vi: nghiên cứu để refine toàn bộ giao diện Neris (Translate Window,
Quick Translate popup, Replace HUD, History, Settings, Onboarding, notices) và bổ sung
light theme theo reference `~/Desktop/neris-auth`. Chưa sửa code.

Nguồn nội bộ (chi tiết + trích dẫn file/dòng):

- `_research/00-current-ui-audit.md` — audit hiện trạng từ code + screenshot preview harness.
- `_research/01-native-macos.md` — Apple HIG, pattern macOS-native, so sánh với shadcn default.
- `_research/02-theming.md` — reference `neris-auth`, Tauri v2 theme API, touchpoint trong repo.

---

## 1. Tóm tắt điều hành

1. Vấn đề không chỉ là màu. App đang là **hai card shadcn bordered** giống form web: mọi thứ
   đều là "box trong box", pill giống nhau, chữ 10–15px arbitrary, label ALL-CAPS ở khắp nơi,
   focus ring phủ cả pane ngay khi mở app, và một footer nhắc lại đúng thứ placeholder đã nói.
2. Identity "ocean" hiện chỉ còn là **một dải blue-grey 220–236°** với các bước sáng tối
   rất gần nhau; tương phản chữ tốt (11.8:1) nhưng tương phản *bề mặt* thấp (bg vs card 1.17:1;
   border 1.30–1.53:1). Vì vậy mọi thứ cùng "nổi" một mức → không có hierarchy.
3. `neris-auth` đã có sẵn Light — **Neris Ocean Mist** + Dark — **Neris Ocean** hoàn chỉnh
   (`:root` / `.dark`), cùng `--radius: 0.75rem`; có thể port palette 1:1 để hai sản phẩm
   cùng một hệ. Điểm khác duy nhất: Neris là Tauri app nên preference nên nằm trong
   `settings.json` (Rust) thay vì `localStorage`, và dùng `app.set_theme(...)` để đổi
   `NSApp.appearance` app-wide — popup/HUD/main/traffic lights/WKWebView tự đổi theo.
4. Hướng refine đề xuất: **"crafted macOS utility"** — ít box hơn, một workspace liền mạch,
   chrome mỏng, typography có thang rõ, metadata nói một lần, accent tiết chế, focus chỉ ở
   vùng đang gõ, popup/HUD là floating card thật sự (shadow token theo theme, padding đủ để
   shadow không bị cắt), Settings theo grouped-list kiểu macOS, có **Appearance: System /
   Light / Dark**.
5. Light mode dùng đúng palette **Ocean Mist** của `neris-auth`; bổ sung token cho elevation
   (shadow), overlay backdrop và (tuỳ chọn) warning/attention vì light mode làm lộ rõ các chỗ
   `bg-black/10` quá nhạt, `border-border/40` gần như tàng hình trên nền trắng, và shadow
   dark 16% bị cắt ở popup/HUD chỉ có 10px padding.
6. Apple HIG (macOS 26 Tahoe) ủng hộ các sửa trên: bỏ all-caps section header (title-style
   capitalization), radius concentric, control 28pt, một primary action, result pane nổi hơn
   source, bỏ đường kẻ header/footer cứng, popover chỉ to bằng nội dung, HUD tối translucent
   capsule. HIG cũng ghi nhận hai điểm cấu trúc của Neris là ít native: nút Settings trên
   toolbar và Settings/History dạng sheet — đưa thành câu hỏi mở của owner (§8).
7. Lộ trình 4 phase (Foundation theme → Shell/panes → Surfaces → Polish + verification);
   mọi thay đổi visual review trên preview harness ở cả hai theme rồi owner mới launch bundle.

---

## 2. Hiện trạng — vì sao "trông generic"

Chi tiết đầy đủ ở `_research/00-current-ui-audit.md`; tóm tắt:

| Mặt | Quan sát | Hệ quả |
| --- | --- | --- |
| Layout | Hai card `rounded-xl border border-border/70 bg-card shadow-sm` chiếm hết chiều cao, 16px gutter | "Hai cái hộp" thay vì một workspace; nội dung 1 câu → ~80% pane trống |
| Toolbar | Tabs pill `bg-muted/80` + 2 icon ghost; không có tên/brand | Yếu tố dễ nhận ra là shadcn default nhất; app vô danh |
| Focus | `focus-within:ring-3 ring-ring/15` trên cả card + textarea `autoFocus` | Mở app là có viền xanh phát sáng quanh pane trái → giống form web |
| Metadata | Pill "English → Vietnamese" xuất hiện 2 lần + "159 characters" + "Azure" cùng một style | Nhiễu; không biết cái nào quan trọng |
| Type | 10 / 11 / 13 / 15px arbitrary; ALL-CAPS + tracking ở mọi label | Một texture duy nhất; hierarchy chỉ nhờ size uppercase |
| Palette | Toast blue-grey, `--popover` = `--secondary`; bg/card 1.17:1; border 1.30–1.53:1 | Bề mặt phẳng, không phân tầng; muted-fg 8:1 nên "muted" không hề nhỏ tiếng |
| Accent | Dark `--accent` = `--primary` (Aurora Blue) + `accent-foreground` trắng | Hover menu thành thanh xanh bão hoà, contrast ~2.2:1 |
| Settings | 8 section dọc, mỗi row là một card bordered; heading 11px uppercase | Form stack dài, nặng, thiếu nhóm |
| History | Row divider + badge 10px + meta 11px | Phẳng, generic |
| Popup | Bản thu nhỏ của main window (header/footer/caps); shadow 16% gần như vô hình trên nền tối; padding 10px < blur 16px | Không "floating"; light mode sẽ lộ viền shadow bị cắt |
| HUD | Capsule `border-border/40 bg-card shadow-lg`, text muted 13px | Ổn nhưng cần elevation token cho light |
| States | Empty/Skeleton tốt; `NoticeView` chỉ khác icon giữa capture/offline/provider | Khó phân biệt nguyên nhân trong 1 liếc |
| Harness | `preview-popup.html`: đổi scene xong reported height về 0, window kẹt 420×120, answer bị cắt; hatch `rgba(255,255,255,0.05)` vô hình ở light | Cần sửa trước khi dùng để duyệt popup 2 theme |

Điểm đáng giữ: cấu trúc state tốt (EmptyState/Skeleton/NoticeView), dark-only token layer
đã đúng chỗ (`ui/src/index.css`), fonts Inter + JetBrains Mono có subset tiếng Việt, preview
harness có sẵn scene cho mọi state, test không phụ thuộc markup nên restyle an toàn.

---

## 3. Reference: `~/Desktop/neris-auth`

- **Light — Neris Ocean Mist** nằm ở `:root`, **Dark — Neris Ocean** ở `.dark`
  (`web/src/index.css:68-144`), `--radius: 0.75rem` dùng chung, shadows dùng chung
  (`@theme inline`, `web/src/index.css:58-61`).
- Preference `system | light | dark` (default `system`), lưu `localStorage["neris-theme"]`,
  áp trước paint bằng `/theme.js` trong `<head>`; React theo dõi bằng
  `useSyncExternalStore` + `matchMedia`.
- UI: dropdown icon-only (`aria-label="Theme"`) với 3 radio System/Light/Dark + icon
  Monitor/Sun/Moon (`web/src/components/theme-menu.tsx`).
- Palette light (exact HSL, xem bảng đầy đủ trong `_research/02-theming.md` §1.1):

| Token | Light — Ocean Mist | Dark — Ocean (hiện tại của Neris) |
| --- | --- | --- |
| `--background` | `hsl(226, 45%, 97%)` | `hsl(234, 23%, 12%)` |
| `--foreground` | `hsl(234, 45%, 14%)` | `hsl(228, 70%, 88%)` |
| `--card` / `--popover` | `hsl(0, 0%, 100%)` | card `hsl(232, 23%, 18%)` / popover `hsl(231, 19%, 26%)` |
| `--primary` | `hsl(221, 80%, 42%)` (Harbor Blue) | `hsl(220, 83%, 75%)` (Aurora Blue) |
| `--secondary` | `hsl(224, 40%, 92%)` | `hsl(231, 19%, 26%)` |
| `--muted` | `hsl(226, 35%, 94%)` | `hsl(236, 25%, 13%)` |
| `--muted-foreground` | `hsl(228, 16%, 40%)` | `hsl(228, 28%, 73%)` |
| `--accent` / `--accent-foreground` | `hsl(220, 80%, 94%)` / `hsl(234, 45%, 14%)` | `hsl(220, 83%, 75%)` / trắng |
| `--destructive` | `hsl(350, 70%, 45%)` | `hsl(350, 74%, 73%)` |
| `--border` / `--input` / `--ring` | `hsl(228, 25%, 88%)` / `hsl(228, 25%, 80%)` / `hsl(221, 80%, 42%)` | `hsl(234, 19%, 26%)` / `hsl(231, 16%, 34%)` / `hsl(220, 83%, 75%)` |

Kiểm tra contrast bằng công thức WCAG (tính trong phiên research):

| Cặp | Dark | Light |
| --- | --- | --- |
| foreground / background | 11.83:1 | 16.14:1 |
| foreground / card | 10.10:1 | 17.51:1 |
| muted-foreground / background | 7.99:1 | 6.06:1 |
| muted-foreground / card | 6.83:1 | 6.58:1 |
| primary / background | 7.82:1 | 6.85:1 |
| destructive / card | 6.05:1 | 5.79:1 |
| background vs card (surface) | **1.17:1** | **1.08:1** |
| border / card | **1.30:1** | **1.37:1** |
| input / card | 1.79:1 | 1.73:1 |

Kết luận: text contrast đạt AA/AAA ở cả hai theme. Vấn đề nằm ở **surface separation**:
dark card chỉ khác bg 1.17:1, light card trắng trên Sea Mist chỉ 1.08:1 → light phụ thuộc
hoàn toàn vào border/shadow; dark hiện phụ thuộc border 70%. Đây là lý do phải có elevation
token theo theme và phải giảm số border thừa.

---

## 4. Nghiên cứu native macOS & pattern desktop cao cấp

Nguồn chi tiết + link từng claim: `_research/01-native-macos.md`.

### 4.1 Apple HIG hiện tại (macOS 26 Tahoe / Liquid Glass)

- Liquid Glass là lớp chức năng cho control/navigation nổi trên content; **không** dùng cho
  content layer; bar/control không nên tự vẽ nền. Hierarchy đến từ layout + grouping, không
  từ trang trí; nơi bar chồng lên content dùng scroll-edge fade thay cho đường kẻ cứng.
  → Các `border-b` dưới pane header và `border-t` trên pane footer của Neris chính là những
  đường kẻ cứng nên thay bằng spacing/tone.
- **Hình học**: fixed / capsule / concentric (radius con = radius cha − padding). Capsule dành
  cho standout action và HUD; control mini/small/medium trên macOS ở dạng rounded rect.
  Apple không công bố số radius; đo cộng đồng (label rõ là community measurement) cho macOS 26:
  26pt window unified-toolbar, 16pt titlebar-only, 26pt sheet.
- **Header/section**: Tahoe chuyển sang **title-style capitalization, không còn ALL-CAPS**.
- **Toolbars**: leading = navigation/title, center = control phổ biến, trailing = item luôn hiển
  thị + primary action; tối đa 3 nhóm; item không bezel, ưu tiên symbol + tooltip; **một**
  prominent action duy nhất.
- **Typography**: macOS không có Dynamic Type; minimum 13pt default, 10pt minimum; ramp
  26/32, 17/22, 15/20, 13/16 (Headline bold, Body), 12/15, 11/14, 10/13; tracking theo size
  (0 @12pt, −0.08 @13, −0.23 @15, −0.31 @16, −0.26 @22). Onboarding/alert ở Tahoe **bolder và
  left-aligned**.
- **Control & contrast**: target mặc định 28×28pt, tối thiểu 20×20pt; contrast 4.5:1 tới 17pt,
  3:1 cho 18pt+/bold, Dark Mode không dưới 4.5:1 và nên hướng 7:1; mỗi màu cần biến thể
  light/dark/Increased Contrast; màu không mang nghĩa một mình.
- **Accent**: màu đặt trên nền của prominent button, không đặt trên label; 1–2 prominent button
  mỗi view.
- **Segmented control**: 2–7 segment đều nhau, dùng noun; dùng để đổi view trong toolbar.
- **HUD panel**: tối, translucent, nhỏ, tiết chế màu — chỉ dùng khi panel thường che nội dung.
- **Sheets/popovers**: sheet trên macOS luôn modal, không xếp chồng; popover chỉ to bằng nội
  dung, trỏ về nguồn, một cái một lúc, không dùng cho cảnh báo.
- **Settings**: HIG nói general settings nên ở cửa sổ Settings riêng, mở bằng ⌘, và **tránh
  nút Settings trên toolbar cửa sổ**; Settings window có toolbar cố định, luôn hiện pane đang
  chọn.
- **Onboarding**: nhanh, optional, interactive; xin quyền đúng ngữ cảnh kèm lý do; không lặp
  lại tutorial đã bỏ qua.
- **Menu bar**: glyph template được system tint, menu bar 24pt; click mở menu trừ khi chức
  năng quá phức tạp.

### 4.2 Vì sao shadcn/Tailwind mặc định trông generic

- shadcn neutral: `--radius: 0.625rem` (10px) sinh 6/8/10/14/18/22/26px; dark palette pure
  gray (`card` và `popover` cùng 0.205, `primary` 0.922, border white/10%); Tailwind Preflight
  xoá margin/border/heading style nên mặc định không có type hierarchy.
- Raycast engineering blog liệt kê "web tells" họ bỏ: `cursor: pointer` trên control, hover
  highlight trên hầu hết control (macOS button/list row không làm vậy), settings dạng modal/
  side panel thay vì window riêng, popover/tooltip là DOM bị cắt ở mép cửa sổ, flicker khi
  đổi view. Họ render popover thành native window và adopt Liquid Glass trên Tahoe.
- Tổng hợp: app craft tách surface bằng **lightness + elevation** thay vì viền; radius lồng
  concentric; một accent cho một primary action; type ramp native có optical tracking; hover/
  motion chỉ xuất hiện khi giải thích state; keyboard focus ngang trọng lượng với hover.

### 4.3 Hệ quả cho từng surface (theo HIG)

- **Shell**: toolbar 48px có footer 36px nhắc lại hint của Source → chrome thừa; Settings
  icon trên toolbar trái HIG (xem câu hỏi mở §8).
- **Panes**: hai card giống hệt nhau, shadow trong cửa sổ không phải pattern Apple, label
  ALL-CAPS trái Tahoe; input và result style giống nhau làm mất cue hierarchy mạnh nhất trên
  màn hình → **result nên "nổi" hơn source** (tone cao hơn, không footer).
- **Popup**: auto-height đã đúng "chỉ to bằng nội dung"; thiếu craft elevation — radius 12px
  + một shadow mềm đọc như web-flat; hairline header/footer đóng khung card thành dialog nhỏ.
- **HUD**: hiện là capsule có border + card bg + muted text → giống mini dialog; HUD chuẩn là
  capsule tối, translucent, gần như không màu.
- **History/Settings**: History nên rõ ràng là modal sheet hoặc inspector panel; search thiếu
  nút clear; Settings là surface xa chuẩn macOS nhất (form 440px 8 section).
- **Onboarding**: nên left-aligned, title đậm, dạy shortcut trực tiếp, xin quyền thành một
  inline step.
- **States**: lỗi inline nên là compact row thay vì boxed alert; spinner nằm trong button đã
  khởi chạy; skeleton khớp metric của text cuối.

---

## 5. Đề xuất thiết kế cụ thể

### 5.1 Visual direction: "crafted macOS utility"

Ba hướng tham khảo:

| Hướng | Đặc trưng | Đánh đổi |
| --- | --- | --- |
| A. macOS native thuần (Spotlight / Translate / System Settings) | Ít chrome, vibrancy, SF-like type, control nhỏ, grouped list | Mất chất "ocean brand" hiện có; vibrancy trong WKWebView/Tauri cần AppKit |
| B. Linear/Raycast dark craft | Dày, sắc, nhiều phím tắt, accent sáng | Dễ thành "dev tool"; light theme khó giữ chất |
| C. **Crafted macOS utility giữ ocean identity (đề xuất)** | Bề mặt phẳng có tầng, typography rõ, ít box, accent tiết chế; palette Ocean/Ocean Mist của `neris-auth`; control nhỏ kiểu macOS; popup/HUD nổi thật | Cần làm lại shell + 5 surface; không vibrancy |

Chọn **C**: giữ brand ocean + palette đã có, mượn ngữ pháp thị giác của macOS (grouped list,
segmented control phẳng, toolbar mỏng, elevation bằng shadow/ring có chủ đích) thay vì mượn
CSS shadcn default.

### 5.2 Token layer (light + dark)

1. **Chuyển dark palette hiện tại thành `.dark { … }`**, đưa Ocean Mist vào `:root` (đúng
   giá trị `neris-auth`); `color-scheme` khai báo theo từng block; bỏ `color-scheme: dark`
   khỏi `html`; giữ `@custom-variant dark (&:is(.dark *))` và cơ chế class `.dark` (vì các
   component shadcn generated dùng `dark:` branches).
2. **Tách surface tokens cho dark** (cải thiện nhỏ, không phá identity):
   - `--popover` nên khác `--secondary` (hiện cùng `hsl(231,19%,26%)`): ví dụ
     `hsl(233, 22%, 21%)` cho popover, `--secondary` giữ 26%.
   - `--accent` dark đang = Aurora Blue + chữ trắng → hover menu 2.2:1. Đổi `--accent`
     thành nền tint tối (ví dụ `hsl(222, 40%, 28%)`) với `--accent-foreground` sáng; chỉ
     `--primary` giữ Aurora Blue. Light đã đúng (Tidal Tint + ink).
   - Cân nhắc `--muted-foreground` dark giảm nhẹ (73% → ~68%) hoặc thêm semantic
     "tertiary" cho meta, để meta thực sự nhỏ tiếng hơn nội dung.
3. **Elevation token theo theme**:
   - Trong `@theme inline`: `--shadow-sm: var(--elevation-sm)` … `--elevation-*` khai báo
     trong `:root` (light) và `.dark`.
   - Light dùng shadow mạnh hơn (đề xuất khởi điểm, tune trong preview):
     sm `0 1px 2px rgba(16,24,40,.06)`, md `0 2px 8px rgba(16,24,40,.10)`,
     lg `0 6px 20px rgba(16,24,40,.14)`, xl `0 10px 28px rgba(16,24,40,.18)`.
   - Dark giữ bộ hiện tại (8–20% black) cho main window, nhưng popup/HUD cần bản đậm hơn
     hoặc padding đủ để shadow không bị cắt (xem 5.6).
4. **Token overlay**: thay `bg-black/10` ở `dialog.tsx`/`sheet.tsx` bằng `var(--overlay)`
   (light: `rgba(13,17,41,.18–.24)`; dark giữ ~10% đen/blur) để backdrop thấy rõ trên light.
5. **Tuỳ chọn màu cảnh báo**: thêm `--warning` / `--warning-foreground` (có thể lấy từ
   Warm Gold `--chart-3` cho dark, amber đậm cho light) để `NoticeView` phân biệt
   capture/offline/provider thay vì tất cả đều neutral.
6. **Không dùng raw colour trong component**, mọi thứ qua token (giữ rule #2 của skill).

### 5.3 Typography

- Định nghĩa thang rõ ràng theo **macOS type ramp** (HIG), thay các arbitrary size rải rác:
  - Title 26/32 semibold (onboarding), 17/22 semibold (sheet/dialog title), 15/20 (pane
    heading), Body 13/16 (UI/control/nội dung phụ), 12/15 (helper/label), 11/14 (footnote).
  - **Nội dung dịch** giữ 15/22 (15px, leading ~1.45–1.5) để đọc tiếng Việt, tương đương
    Title 3 của Apple; đây là ngoại lệ có chủ đích so với body UI 13px.
  - Tracking theo optical size kiểu SF (Inter chỉnh tương đương): ~0 ở 12px, −0.08px ở
    13px, −0.23px ở 15px, −0.31px ở 16px, −0.26px ở 22px.
  - Giảm arbitrary values: `text-[0.625rem]`, `text-[0.6875rem]`, `text-[0.8125rem]`,
    `text-[0.9375rem]` → token ở trên.
- **Bỏ ALL-CAPS tràn lan**: Tahoe dùng **title-style capitalization** cho section header,
  không còn all-caps; pane label / section heading dùng 12–13px semibold sentence-case, một
  màu muted duy nhất. Chỉ giữ uppercase ở nơi thật sự là eyebrow (nếu còn) và không lặp lại.
- **Hierarchy**: nội dung 15px/1.55 `foreground/95`; meta 11–12px `muted-foreground`;
  không dùng pill cho text thường.
- **Kbd/shortcut dùng JetBrains Mono**: `ui/src/components/ui/kbd.tsx:8` đang là
  `font-sans` → đổi sang `font-mono` (JetBrains Mono đã bundle); `tabular-nums` cho số ký tự.
- **Giữ Inter + subset Vietnamese** (bắt buộc), kiểm tra lại diacritic sau khi đổi size/weight.

### 5.4 Translate Window — shell & panes

Thay đổi lớn nhất nằm ở đây:

1. **Một workspace thay vì hai hộp**:
   - Một container chung (`bg-card` trong light, `bg-background`/`bg-card` dark) với **một
     hairline divider dọc** giữa hai pane; bỏ border + radius của từng card, hoặc giữ radius
     chung cho cả khung. Kết quả: mắt đọc như editor/IDE (input → output), không phải 2 form.
   - Nếu vẫn muốn 2 card: giảm radius inner xuống ~8px (`rounded-lg`), border chỉ 1px
     `border-border/60`, shadow chỉ ở light. Theo HIG, **không dùng card shadow trong cửa
     sổ** — shadow dành cho floating surfaces (popup/HUD/sheet); radius theo hệ concentric
     (floating card 16px, card trong window 12px, control 8px, chip 6px; con = cha − padding).
   - **Result pane nổi hơn Source**: tone cao hơn (ví dụ Source = `bg-background`, result =
     `bg-card`), result không có footer; Source là nơi duy nhất có primary action.
   - Bỏ đường kẻ header/footer toàn chiều rộng: dùng inset divider (không chạm mép card) hoặc
     chênh tone/spacing, nhất là trong dark nơi border 70% đang khá rõ.
2. **Bỏ focus ring quanh cả pane**: xoá `focus-within:border-ring/50 focus-within:ring-3
   focus-within:ring-ring/15` (`TranslatePanes.tsx:78`); chỉ giữ caret + (tuỳ chọn)
   `focus-visible` trên control. Textarea vẫn `autoFocus` nhưng không còn viền xanh.
3. **Toolbar**:
   - Mode switch thành segmented control phẳng kiểu macOS: 2 segment đều nhau, track
     `bg-muted` (không border), item selected `bg-card shadow-sm` + text foreground; radius
     ~7px; chiều cao ~28px (control default macOS 28×28pt, tối thiểu 20×20pt).
     Lưu ý: `TabsTrigger` generated có nhánh dark `data-active:border-input
     data-active:bg-input/30` (`components/ui/tabs.tsx:62`) — đây chính là viền pill hiện tại;
     cần override/trim để hai theme cùng một dáng phẳng. Light hiện đã là `bg-background`
     không viền.
   - Có thể thêm tên/mark nhỏ bên trái (sau traffic light inset) hoặc giữ trống; History/
     Settings là icon 32px ghost với tooltip. Bỏ border dưới toolbar hoặc giảm còn
     `border-border/40`.
4. **Metadata nói một lần**:
   - Direction: hiển thị 1 lần (header pane kết quả hoặc chip giữa hai pane) dạng text 12px
     muted, không pill; bỏ pill trùng ở Source.
   - Character count: chỉ hiện khi có text, 11px `tabular-nums` muted, góc phải footer
     Source; không pill.
   - Provider: text nhỏ "via Azure" cạnh label kết quả (không pill).
   - Kết quả: giảm từ 3–4 pill cùng lúc xuống 0–1 pill.
5. **Action hierarchy**:
   - Primary button `Translate/Improve` gọn kiểu macOS (`size="sm"` ~28–32px, radius 7px,
     px-3), đặt trong footer trái; hint text 12px muted chỉ hiện khi đủ chỗ (giữ rule cũ).
     Có thể cân nhắc nút arrow ở giữa hai pane (translate/swap) nhưng không bắt buộc.
   - `Swap`/`Copy` ở header phải là **icon button 28×28px** (icon 16px, stroke ~1.75–2) kèm
     tooltip, ghost; hover chỉ nhẹ (~5% fill) — tránh hover fill trên mọi text button.
   - Không dùng `cursor: pointer` kiểu web trên control (macOS button không đổi con trỏ);
     hover chỉ dành cho icon button và list row.
6. **Empty state**:
   - Result pane: empty block gọn, canh theo trục nội dung (có thể top-aligned thay vì giữa
     card), icon 16–20px stroke 1.5, title 13px, detail 12px; giảm cảm giác "trống" khi
     pane cao 700px.
   - Source placeholder: 13–14px muted, nhắc shortcut bằng `Kbd` inline (không lặp lại footer).
7. **Footer**: HIG nói bottom bar chỉ nên chứa thông tin phụ không critical và có thể bị
   đẩy khỏi màn hình; footer hiện tại nhắc lại hint của Source → **bỏ hẳn** hoặc rút còn status
   line 24–28px; shortcut hint chọn **một nơi duy nhất** (placeholder inline `Kbd` trong pane,
   menu bar command, onboarding).
8. **Default window**: giữ 960×640 / min 680×460; xem lại padding content 16px → 12–16px
   tuỳ fidelity (macOS thường 12–16 gutter). Không đổi hành vi.

### 5.5 Settings, History, Onboarding

- **Settings sheet** (HIG notes: một cửa sổ Settings riêng mở bằng ⌘, và tránh nút Settings
  trên toolbar là chuẩn macOS hơn; nếu giữ sheet, cải thiện theo grouped inset form):
  - Sắp lại theo **grouped inset list kiểu macOS**: mỗi nhóm là 1 card `bg-card` (light)
    / `bg-card/60` (dark) với các row 44–48px ngăn cách bằng hairline; nhãn bên trái, control
    28pt bên phải — bỏ việc mỗi row là một card riêng.
  - Thêm section **Appearance** ở đầu (hoặc ngay sau Language Pair): segmented System /
    Light / Dark với icon Monitor/Sun/Moon, lưu qua `settingsWriter` mutation `theme`.
  - Section header 12/15 semibold **title-case** (không ALL-CAPS), helper 12/15; radius group
    8px, padding 12px.
  - Shortcut rows: label + mô tả bên trái, `Kbd` (mono) + nút Change bên phải; lỗi inline
    12px destructive.
  - Provider rows, Updates, Reset theo cùng grouped style; Reset giữ nguyên hành vi.
  - Sheet rộng 440–480px; title 17/22 semibold.
  - Kiểm tra light: `bg-card/50` trên Sea Mist bị loãng → dùng `bg-card` hoặc `bg-muted/60`.
- **History**:
  - Row 48–56px, selection fill `bg-muted/50` (không row border); source 13/16 `foreground`
    (line-clamp-2), result 12/15 muted (line-clamp-2), meta line 11/14 "Translate · 1 hour
    ago" không badge box; focus ring inset 2px.
  - Group theo ngày với header 12/15 semibold title-case (Today / Yesterday / Older).
  - Search field 32px kiểu macOS, có nút clear; giữ autoFocus.
- **Onboarding** (HIG: nhanh, optional, interactive; left-aligned + bolder ở Tahoe):
  - Left-aligned: mark 40–48px, title 26/32 semibold, description 13/16;
    4 shortcut thành list 2 cột (key column + description column) với Kbd mono; khối
    Accessibility là **một inline row** (icon + text + nút) thay vì card chứa nút; footer 1
    primary button "Got it" bên phải.
  - Có thể thêm bước nhỏ chọn Appearance? Không bắt buộc — theme mặc định `system` đã tự
    đúng; để Settings lo.
- **NoticeView / states** (HIG: lỗi inline nên là compact row, không phải boxed alert;
  alert chỉ cho critical/actionable; spinner thuộc button đã khởi chạy):
  - Lỗi inline trong pane/popup: row gọn (icon 16px, title 13/16, detail 12/15, action
    outline); có thể giữ `Alert` component nhưng bỏ padding/border lớn kiểu card.
  - Thêm `--warning` tint cho capture/offline/provider; error giữ destructive; ok giữ
    primary; icon + màu + border trái 2px để phân biệt trong một liếc.
  - Skeleton khớp metric text cuối (15px/22, 3 dòng thay vì 4 bar 14px), spinner nằm trong
    button Translate/Improve; empty pane là hint 12/15 left-aligned kèm `Kbd` inline.

### 5.6 Quick Translate popup & Replace HUD

- **Popup** (HIG popover: chỉ to bằng nội dung, trỏ về nguồn; auto-height hiện tại đã đúng):
  - Tăng transparent padding từ 10px (p-2.5) lên ~16px (p-4) để shadow không bị cắt (bug
    tiềm ẩn ở light; `set_height` đã tính theo padding nên chỉ cần đổi hằng số trong
    `PopupView.tsx`). Riêng agent HIG đề xuất 12px padding + shadow 2 lớp (contact + key
    shadow) — nếu giữ padding 12px thì phải dùng shadow gọn hơn (blur ≤ 12px), còn không
    thì p-4 + shadow-lg là an toàn hơn cho light.
  - Card: radius **16px** (floating tier, concentric với padding), light: `border-border` +
    shadow 2 lớp + inner top highlight 1px; dark: `border-border/40` + elevation shadow đậm
    hơn một chút cho nổi trên app tối. Không blur bắt buộc; nếu thêm thì phải có fallback
    opaque dưới reduced-transparency.
  - Giảm chrome: header 32px chỉ còn caption **title-case** "Quick Translate" + meta
    "Vietnamese → English · Azure" 12px muted (hoặc bỏ caption, chỉ meta); source 13px muted
    2-line; answer 15/22; footer 32px hint 11px + Copy ghost 26px. Bỏ 1 trong 2 đường kẻ
    header/footer để card nhẹ hơn.
  - Giữ rule: popup không dùng Radix/portal, không đổi cơ chế non-activating NSPanel.
- **HUD** (HIG: dark, translucent, small, colour-restrained, capsule — kể cả trong light
  theme): capsule bo tròn hoàn toàn, nền tối translucent (~85% đen + blur nếu làm được, fallback
  đặc), **không border**, text 12px medium gần trắng, spinner 12px; giữ nguyên grace 120ms
  và một dòng. Đây là ngoại lệ có chủ đích của light theme: HUD luôn tối theo chuẩn macOS.

### 5.7 Motion & accessibility

- HIG không cho con số duration; đề xuất bám sát trải nghiệm macOS: 120–160ms ease-out cho
  control states; 180–220ms fade + scale 1–2% cho floating surface; không bounce khi mở lại;
  **không animate height của popup**; opacity-only hoặc instant dưới Reduce Motion
  (`index.css` đã có rule `prefers-reduced-motion`). Không thêm transition cho đổi theme
  (token flip tức thì).
- Mọi control có `:focus-visible` rõ ở cả hai theme (ring Harbor Blue light / Aurora dark),
  contrast ring ≥ 3:1 với nền.
- Kiểm tra light: placeholder, muted text, icon `muted-foreground/70`, destructive trên card,
  badge `bg-muted/70`, skeleton `bg-foreground/10`, scrollbar `--border`/`--input`.
- Kiểm tra Vietnamese diacritics ởInter sau khi đổi scale; không prune font subsets.

---

## 6. Kiến trúc theme System / Light / Dark

Nguồn đầy đủ + trích dẫn crate/docs: `_research/02-theming.md`.

### 6.1 Quyết định

- **`Settings.theme: "system" | "light" | "dark"` trong `settings.json` là nguồn sự thật
  duy nhất** (không dùng `localStorage` như `neris-auth` vì Rust cần biết trước khi webview
  paint và để style native surfaces).
- Rust gọi `app.set_theme(...)` (`None` = System, `Some(Theme::Light/Dark)`). Trên macOS
  `tao` map thành `NSApp.setAppearance` — **app-wide**: main window chrome/traffic lights,
  native dialogs, tray menu, popup NSPanel, HUD NSPanel và `prefers-color-scheme` của mọi
  WKWebView đổi cùng lúc. Không cần code theme riêng cho popup/HUD.
- CSS: `:root` = light (Ocean Mist), `.dark` = dark (Ocean); `/theme.js` (mới,
  `ui/public/theme.js`) chạy đồng bộ trong `<head>` của cả 3 trang, đọc
  `matchMedia("(prefers-color-scheme: dark)")`, toggle `.dark` + `color-scheme` +
  `data-theme` trước paint; nghe `change` để theo System khi macOS đổi appearance.
- Không cần permission `core:window:allow-set-theme` vì JS không gọi `setTheme`.

### 6.2 Touchpoint checklist

| Area | File | Việc |
| --- | --- | --- |
| Model | `crates/core/src/model.rs` | `ThemePreference` enum (snake_case, default System), `Settings.theme` `#[serde(default)]`, `Default`, test serde compat file cũ |
| Shell config | `crates/app/tauri.conf.json:23` | bỏ `"theme": "Dark"` (đang ép app-wide dark lúc tạo window) |
| Shell runtime | `crates/app/src/main.rs` (`setup`, `save_settings`) | `apply_theme` trong `setup` trước khi show; gọi lại khi `save_settings` đổi theme |
| CSS | `ui/src/index.css` | light `:root` + dark `.dark`, `color-scheme` theo theme, elevation/shadow tokens, `--overlay`, (tuỳ chọn `--warning`), fix `--accent`/`--popover` dark |
| Pre-paint | `ui/public/theme.js` (mới), `ui/index.html`, `ui/popup.html`, `ui/hud.html`, preview html | bỏ `class="dark"` hard-coded, thêm `<meta name="color-scheme">` + script |
| TS wire | `ui/src/ipc.ts` | `ThemePreference`, `Settings.theme` |
| Write protocol | `ui/src/settingsWrite.ts` | mutation `{ kind: "theme", theme }` theo pattern `save_history` |
| Settings UI | `ui/src/SettingsPane.tsx` | section Appearance (segmented System/Light/Dark) + `saveTheme` |
| Fixtures/tests | `settingsWrite.test.ts`, `shortcuts.test.ts`, `providerKey.test.ts`, `providerStatus.test.ts`, `preview/mockIpc.ts` | thêm `theme: "system"`; test save/no-op/failed; pure `resolveTheme` test nếu cần |
| Preview | `preview/PreviewApp.tsx`, `preview/PopupPreview.tsx` | toggle Light/Dark/System cho harness; sửa hatch dark-only; sửa bug scene switch popup (kẹt 420×120) |
| Docs | `DESIGN.md`, `.claude/skills/neris-ui/SKILL.md`, `docs/adr/0006-*` (hoặc ADR mới) | bỏ "dark-only"; ghi Theme Rules, token light/dark, quy trình review 2 theme |

### 6.3 Rủi ro cần verify trên bundle thật

1. **Startup flash (medium)**: windows tạo trước `.setup()` nhưng đều `visible: false`;
   gọi `apply_theme` ở đầu `setup()`. Kịch bản cần test: OS Light + saved Dark (onboarding
   lần đầu), và ngược lại. Nếu flash: set `NSApp.setAppearance` đồng bộ qua
   `crates/platform-macos` (objc2 đã có sẵn qua tauri-nspanel).
2. **WKWebView có theo `NSApp.appearance` không**: Tauri chỉ forward theme xuống webview trên
   Windows; macOS dựa vào AppKit effective appearance. Cần xác nhận trên signed bundle. Nếu
   không: fallback emit event/đọc `settings.theme` và toggle `.dark` từ explicit value
   (tốn thêm code, có thể flash).
3. **Popup/HUD light**: border `/40` gần như vô hình, shadow 16% bị cắt do padding 10px,
   `bg-black/10` overlay quá nhạt — đã có giải pháp ở 5.2/5.6.
4. **Generated shadcn components** có `dark:` branches (button/input/textarea/select/switch/
   tabs/badge/kbd) → phải giữ cơ chế `.dark` trên `<html>`, không chuyển sang media-only.
5. **Reset settings** giữ `theme` (spread `..current`), copy hiện tại vẫn đúng ("Reset
   shortcuts and language pair").
6. **Old settings.json** thiếu `theme` → `System` nhờ serde default, không cần migration.
7. `prefers-color-scheme` trong preview harness là của browser, không phải Tauri → cần
   toggle thủ công trong harness để review cả 2 theme.

---

## 7. Lộ trình đề xuất

| Phase | Nội dung | Kết quả kiểm chứng |
| --- | --- | --- |
| 0. Chốt quyết định | Owner trả lời câu hỏi mở §8; test nhanh `app.set_theme` + WKWebView trên bundle (spike nhỏ); nếu muốn xem trước: dựng 1 prototype tĩnh trong preview harness cho Translate Window + Popup ở 2 theme | Ghi vào ADR-0011, cập nhật `DESIGN.md`/skill |
| 1. Theme foundation | Tokens light/dark + elevation/overlay; `Settings.theme` Rust+TS; `apply_theme`; `/theme.js`; Appearance section; fixtures/tests; preview toggle; sửa harness popup | `npm run typecheck && npm test && npm run build`; `./scripts/test.sh`; preview 2 theme |
| 2. Shell & Translate Window | Bỏ focus ring pane; unified workspace/divider; segmented control phẳng; metadata gọn; typography scale; button sizes; empty/notice refinements | Preview screenshots 2 theme; contrast checks; check table |
| 3. Surfaces | Settings grouped + Appearance; History; Onboarding; Popup; HUD; NoticeView warning; sửa preview-popup | Preview 2 theme; build bundle cho owner launch |
| 4. Polish & verify | Motion/QA, light-mode contrast, Vietnamese diacritics, popup/HUD trên nền sáng/tối, bundle manual checks | `checks/` table, owner walkthrough |

Ghi chú process: repo dùng local markdown tracker `.scratch/<feature>/`; nên tạo
`.scratch/ui-refine/spec.md` + `issues/` sau khi chốt hướng (có thể dùng `/to-spec` +
`/to-tickets`), và cập nhật `roadmap/ui-redesign.md` (đang ghi light theme là out of scope —
milestone mới sẽ supersede).

---

## 8. Câu hỏi mở cần owner quyết

1. **Vị trí theme control**: chỉ trong Settings → Appearance (đề xuất), thêm icon menu ở
   toolbar như `neris-auth`, hay cả hai?
2. **Dark palette**: được phép tinh chỉnh token dark (tách `--popover` khỏi `--secondary`,
   đổi `--accent` dark khỏi Aurora Blue, giảm nhẹ muted) hay giữ nguyên 100% giá trị hiện
   tại để bảo toàn identity?
3. **Default theme cho máy mới**: `System` (đề xuất, theo Mac) hay `Dark` (giữ hiện trạng)?
4. **Mức thay đổi layout Translate Window**: unified workspace + divider (đề xuất) hay giữ 2
   card nhưng tinh chỉnh border/radius/shadow? Có muốn xem prototype/mockup trước không?
5. **Shadow theo theme**: có được tách elevation light/dark (đề xuất) hay dùng chung như
   `neris-auth`?
6. **Popup/HUD light**: chấp nhận tăng transparent padding lên ~16px (window cao/rộng thêm
   12px mỗi chiều) để shadow không bị cắt?
7. **Thêm token `--warning`** cho NoticeView (đề xuất) hay giữ palette chỉ có primary/
   destructive?
8. **Light mode popup trên nền trắng**: ưu tiên border đậm hơn + shadow, hay dùng nền hơi
   Sea Mist thay vì trắng tuyệt đối cho card nổi?
9. **Baseline thẩm mỹ**: học layout/type/control của macOS 26 Tahoe nhưng giữ bề mặt đặc
   (không Liquid Glass translucency) — đề xuất — hay muốn tiến gần Liquid Glass (blur, scroll
   edge fade, capsule control)?
10. **Cấu trúc surface**: giữ Settings/History là sheet trong cửa sổ (như hiện tại, đơn giản,
   ít code) hay chuyển Settings thành cửa sổ riêng (⌘,) và History thành inspector panel kiểu
   macOS (đúng HIG hơn, nhưng đổi hành vi + cửa sổ mới, cần ticket riêng)?
11. **Typeface**: giữ Inter (đã bundle, Vietnamese-safe, có tracking chỉnh kiểu SF) — đề xuất —
    hay chuyển sang SF Pro qua `-apple-system` (native hơn nhưng mất nhất quán cross-platform
    và phụ thuộc font hệ thống)?
12. **HUD trong light theme**: chấp nhận HUD luôn tối translucent theo chuẩn macOS, hay muốn
    HUD cũng đổi sáng theo theme?

---

## 10. Quyết định đã chốt (owner, 2026-12-26: "cứ theo suggestion của bạn")

Các câu hỏi mở §8 được chốt theo đề xuất trong báo cáo:

1. **Dark palette**: được phép tinh chỉnh token (`--popover` tách khỏi `--secondary`, `--accent`
   dark thành nền tint thay vì Aurora Blue, giảm nhẹ `--muted-foreground`).
2. **Default theme máy mới**: `System`.
3. **Translate Window**: unified workspace + divider; result pane nổi hơn source; làm prototype
   trong preview harness trước khi đụng Rust.
4. **Cấu trúc surface**: giữ Settings/History là sheet trong cửa sổ ở phase này (chuyển
   Settings thành cửa sổ riêng/History inspector để sau nếu cần).
5. **HUD**: luôn tối translucent capsule theo chuẩn macOS, kể cả light theme.
6. **Shadow**: tách elevation token theo theme (light mạnh hơn).
7. **Popup/HUD padding**: tăng transparent padding lên 16px để shadow không bị cắt.
8. **Warning token**: thêm `--warning` / `--warning-foreground` cho NoticeView.
9. **Baseline thẩm mỹ**: layout/type/control theo macOS 26 Tahoe nhưng bề mặt đặc, không
   Liquid Glass translucency.
10. **Typeface**: giữ Inter (bundled, Vietnamese-safe) với tracking chỉnh kiểu SF.
11. **Theme control**: đặt trong Settings → Appearance (segmented System/Light/Dark).

---

## 9. Nguồn

- Nội bộ: xem danh sách file trong `_research/00-current-ui-audit.md`,
  `_research/01-native-macos.md`, `_research/02-theming.md` (mỗi claim có file:line hoặc URL).
- `~/Desktop/neris-auth/DESIGN.md`, `web/src/index.css`, `web/src/lib/theme.ts`,
  `web/src/components/theme-menu.tsx`, `web/public/theme.js`.
- Apple Human Interface Guidelines & tài liệu Tauri v2/tao/wry/tauri-nspanel: trích dẫn cụ
  thể trong `_research/01-native-macos.md` và `_research/02-theming.md`.
