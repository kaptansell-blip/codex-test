# DESIGN.md — Demir Defteri

Design reference and rules for every screen of Demir Defteri, the gym workout log in this repo.

**Part 1** studies 10 real websites in our niche (workout trackers, training apps and connected fitness)
and pulls out what makes each one work. **Part 2** turns those findings into rules that every page follows.
Part 2 is the binding part. Part 1 is the evidence behind it.

> Screenshots were captured on 2026-11-29 with headless Chromium at 1440×900 (desktop) and
> 390×844 (phone), then saved in [`design-refs/`](design-refs/). Font names, sizes and colors were
> read from each live page's computed styles, not estimated from the images. Pages change often;
> Tonal and Ladder were running Black Friday promotions that day.

---

## Part 1 — Ten reference sites

| # | Site | Category | Why it's here |
|---|------|----------|---------------|
| 1 | [Hevy](https://www.hevyapp.com) | Workout tracker | Closest product to ours; its set table is our set table |
| 2 | [Strong](https://www.strong.app) | Workout tracker | The calmest, most restrained tracker brand |
| 3 | [Boostcamp](https://www.boostcamp.app) | Programs + tracker | Loudest, most "lifter" typography |
| 4 | [Liftosaur](https://www.liftosaur.com) | Programmable tracker | Friendly, light, dense with features |
| 5 | [MacroFactor](https://macrofactor.com) | Nutrition + training | Black-and-white discipline, product shown as data |
| 6 | [Runna](https://www.runna.com) | Training plans | Best dark theme with one warm accent |
| 7 | [Strava](https://www.strava.com) | Training social | One brand color used everywhere, nothing else |
| 8 | [Tonal](https://tonal.com) | Connected strength | Premium type, mint highlight band |
| 9 | [Future](https://future.co) | 1-on-1 coaching | Photo-led, quiet, high-end |
| 10 | [Ladder](https://www.joinladder.com) | Strength programs | Black with a single neon CTA |

---

### 1. Hevy — the set table done right

<img src="design-refs/hevy-desk.jpg" alt="Hevy home page, desktop" width="640"> <img src="design-refs/hevy-phone.jpg" alt="Hevy home page, phone" width="180">

- **Layout:** Classic split hero, with copy on the left and a phone plus watch on the right. Below it, each feature gets one row, with the screenshot and the text alternating sides.
- **Type:** Inter 600, 64px / 1.2 headline on three short lines ("Log Workouts / **Get Stronger** / Stay Motivated"). The middle line is colored. Body is 14px.
- **Color:** White and `#F7F9FB` cool grey surfaces, text `#191A1B`, one blue `#267FE8` for the headline word, links and the primary button. Completed sets in the product shot are **green-filled rows**.
- **Spacing:** Generous gutters around a narrow column. Buttons are 49px tall with a 12px radius.
- **Take from it:** In the set table, a done set is shown by filling the whole row, not only by a checkmark. Use one accent for actions and keep green for "done".

### 2. Strong — say less

<img src="design-refs/strong-desk.jpg" alt="Strong home page, desktop" width="640"> <img src="design-refs/strong-phone.jpg" alt="Strong home page, phone" width="180">

- **Layout:** A centered hero over a darkened photo, then long alternating phone-and-copy sections, each taking almost a full screen. One full-width **yellow band** ("Strength in Numbers") breaks the rhythm.
- **Type:** Inter only. 56px / 1.2 at weight 600 for headings, with two-word sentences ("Think less. Lift more.", "Workout. Notebook. Reinvented.").
- **Color:** Slate navy `#202A35` hero, `#F3F3F3` and white sections, text `#161616`. Yellow `#FCCB26` is used only for the stats band.
- **Spacing:** A lot of empty space, roughly one idea per viewport. Nothing on the page competes with the phone screenshot.
- **Take from it:** Short, confident labels. Use a saturated color for one purpose only, here for showing numbers.

### 3. Boostcamp — the lifter's voice

<img src="design-refs/boostcamp-desk.jpg" alt="Boostcamp home page, desktop" width="640"> <img src="design-refs/boostcamp-phone.jpg" alt="Boostcamp home page, phone" width="180">

- **Layout:** A full-bleed dark hero with a gym photo at low opacity and a centered headline. On phone it becomes a stat row (1.5M+ users / 120M+ workouts / 14,000+ programs) right under the CTA. Later sections switch to a warm off-white.
- **Type:** HM Archivo **900, condensed, uppercase**, 124px with line-height 0.86 and tracking of about +1.5px. Labels are Inter Tight 12px uppercase with **+1.9px tracking**.
- **Color:** Near-black `#0B0B0A`, warm off-white `#F3F1EC` for both text and light surfaces, muted taupe `#A8A49B` for secondary text. Yellow `#FCC100` is used only for one headline word ("ACTUALLY") and the main CTA.
- **Spacing:** Very large section padding (about 280–330px top on desktop). The headline lines are set tight, everything else airy.
- **Take from it:** Condensed heavy capitals feel like a gym. Pair them with a tracked-out small-caps label style. Big numbers with a small caption underneath.

### 4. Liftosaur — friendly density

<img src="design-refs/liftosaur-desk.jpg" alt="Liftosaur home page, desktop" width="640"> <img src="design-refs/liftosaur-phone.jpg" alt="Liftosaur home page, phone" width="180">

- **Layout:** A split hero, then a stack of **tinted rounded panels** (lavender `#EFEAFF`, cream `#FFF8EC`), each holding one feature. The page is long but easy to scan.
- **Type:** Poppins 700, 48px / 1.2. Two words of the headline are colored differently ("**planner**" purple, "**tracker**" red). Body is 18px / 1.55.
- **Color:** Purple `#8356F6` primary and teal `#28839F` links on white. Panels are pastel tints of the same hues.
- **Spacing:** Panels use 24–32px inner padding with a large radius. A lot of content fits without feeling cramped.
- **Take from it:** Tinted panels group dense tool content well, which suits our Tools tab. Two colored headline words is the limit; more turns into noise.

### 5. MacroFactor — data as decoration

<img src="design-refs/macrofactor-desk.jpg" alt="MacroFactor home page, desktop" width="640"> <img src="design-refs/macrofactor-phone.jpg" alt="MacroFactor home page, phone" width="180">

- **Layout:** A black hero with a short centered title, then three phones in perspective showing **charts and numbers**, not lifestyle photos.
- **Type:** "Macro Sans", a wide extended face at weight 700, uppercase, 52px with line-height under 1 ("EAT SMARTER"). DM Sans 16 / 24 for body in `#4C4C4C`.
- **Color:** Strictly black `#000`, white and `#F9F9F9`, with no brand accent at all. The only color on the page comes from the chart lines inside the app screens.
- **Spacing:** Sections use 64px vertical padding. The pill-shaped "DOWNLOAD" button is small and outlined.
- **Take from it:** A monochrome frame lets the user's own data be the color. Charts deserve a dark, quiet surround.

### 6. Runna — the best dark theme in the set

<img src="design-refs/runna-desk.jpg" alt="Runna home page, desktop" width="640"> <img src="design-refs/runna-phone.jpg" alt="Runna home page, phone" width="180">

- **Layout:** A centered dark hero over faint topographic line art, a row of five phones, then a **diagonal cut** into white sections. Later there are teal review cards, a "How it works" icon row and an FAQ list.
- **Type:** Manrope 700, **96px / 0.95, tracking −4.8px (−5%)**. Body is Inter 24 / 1.3 at 60% white opacity. It is the tightest, most confident headline in the set.
- **Color:** Charcoal `#161616`, coral `#F07561` for headline words and CTAs, a secondary teal `#72BAAF`, and grey `#70767C` for muted text.
- **Spacing:** CTAs are compact (48px tall, 4px radius), centered with a one-line reassurance underneath ("First week free. Cancel anytime.").
- **Take from it:** Dark backgrounds need a warm accent. Negative tracking on big headlines. Put a quiet reassurance line right under the main button.

### 7. Strava — one color, total consistency

<img src="design-refs/strava-desk.jpg" alt="Strava home page, desktop" width="640"> <img src="design-refs/strava-phone.jpg" alt="Strava home page, phone" width="180">

- **Layout:** Desktop puts a sign-up card in the middle with action photos on both sides. Phone uses a full-bleed photo with a centered pill CTA.
- **Type:** Strava's own Boathouse face, with modest sizes (headline around 24px) and 14px UI text with slight positive tracking.
- **Color:** White and `#F9F8F5` warm grey, text `#43423F`, and one orange `#FC5200` for the logo, the primary button and links. Secondary buttons are near-white with a hairline border.
- **Spacing:** Compact, functional forms. Buttons are 43px tall with a 4px radius and full width inside the card.
- **Take from it:** A brand can live entirely in one hue applied with discipline. The UI does not need big type to feel strong.

### 8. Tonal — premium type, one highlight band

<img src="design-refs/tonal-desk.jpg" alt="Tonal home page, desktop" width="640"> <img src="design-refs/tonal-phone.jpg" alt="Tonal home page, phone" width="180">

- **Layout:** A full-bleed photo or video hero with left-aligned copy. Directly under it, a full-width **mint band** carries the most important message and two text links.
- **Type:** GT Extended 500, **72px / 1.0, tracking −4%**, with GT America 18px / 1.4 body (also slightly negative tracking). CTAs are small uppercase with a trailing arrow.
- **Color:** Warm white `#FCF8F5`, black text, cream `#F8F0E6` primary button, mint `#80FFBA` for badges and the band, deeper green `#31CC93`.
- **Spacing:** Buttons are 52px tall with a 10px radius and 8 × 24px padding. The page edge padding is wide and the left alignment strict.
- **Take from it:** An extended or wide face at large size reads as premium. Use one bright band, not several.

### 9. Future — photography carries the page

<img src="design-refs/future-desk.jpg" alt="Future home page, desktop" width="640"> <img src="design-refs/future-phone.jpg" alt="Future home page, phone" width="180">

- **Layout:** A full-bleed portrait photo with a lower-left text block. On phone it becomes centered text with the app screen below.
- **Type:** "seasonMix", a **light** (weight 400) display face at 84px / 1.0, tracking −1%, with seasonSans 16px at a 550 weight for body. It is the only site here that whispers instead of shouting.
- **Color:** Black, white, `#F0F0F0` and grey `#B6B7B8`. All the color comes from the photo.
- **Spacing:** One white pill button with a soft shadow. Price and terms sit directly under it in small type.
- **Take from it:** Restraint works: a light headline, one button, and the facts (price) right next to the action.

### 10. Ladder — black and one neon

<img src="design-refs/ladder-desk.jpg" alt="Ladder home page, desktop" width="640"> <img src="design-refs/ladder-phone.jpg" alt="Ladder home page, phone" width="180">

> Ladder's hero photo loads from an image host this environment does not allow, so the screenshot shows a black area where the photo would be. Its type, color and layout are accurate.

- **Layout:** A black page with a promo strip on top, a heavy centered headline, and one pill CTA.
- **Type:** EK Modena Extended Heavy, uppercase, 50 / 60 with **+1.5px tracking**. Body is SF Pro Display 18px / 1.4.
- **Color:** `#0E0E0E` and `#FAFAFA` only, plus neon yellow-green `#E6FF00` for the CTA and supporting microcopy.
- **Spacing:** The CTA is a wide pill (about 190 × 45px). Supporting copy sits in a single line underneath.
- **Take from it:** On black, one high-luminance accent is enough to make the primary action impossible to miss.

---

### What the ten have in common

1. **One accent, used for action.** Every site has a single saturated "do this" color: Hevy blue, Strava orange, Runna coral, Ladder neon, Boostcamp yellow. A second color, if present, has a different job (Hevy green = done, Tonal mint = announcement).
2. **Headlines are big and tight; body is calm.** Display sizes of 48–124px at line-height 0.86–1.2, often with negative tracking (Runna −5%, Tonal −4%). Body text is an ordinary 14–18px sans.
3. **Lifter brands go condensed or extended, in capitals.** Boostcamp, Ladder and MacroFactor all use heavy uppercase faces. Trackers aimed at a broader audience (Hevy, Strong, Liftosaur) use a friendly geometric sans in sentence case.
4. **Numbers are shown, not described.** Stat rows (Boostcamp, Strong), set tables (Hevy, Liftosaur) and charts (MacroFactor) are the visuals, so the product itself does the selling.
5. **Neutrals are tinted, not pure grey.** Warm: Boostcamp `#F3F1EC`, Strava `#F9F8F5`, Tonal `#FCF8F5`. Cool: Hevy `#F7F9FB`, Strong `#202A35`.
6. **Tap targets are 42–52px with modest radii** (4px Strava/Runna/Boostcamp, 10–12px Tonal/Hevy, or a full pill for Ladder/Future/Strava mobile).
7. **One idea per screen** on mobile. Phone layouts stack to a single column and keep one CTA visible at a time.

---

## Part 2 — Rules for every Demir Defteri page

These rules match the tokens already defined at the top of [`styles.css`](styles.css). When this file and the CSS disagree, fix whichever one is wrong. Don't let them drift apart silently.

### Identity in one sentence

**A lifter's notebook: Boostcamp's condensed capitals for headings, Hevy's set table for the work, a single plate-blue accent, and the user's own numbers as the main visual.**

### Layout

- **Phone first.** One column, max width `35rem` (560px), with a side gutter of `max(16px, safe-area)`. Larger screens get the same column centered, not a wider grid.
- **One job per screen.** Each tab answers one question (start, log, look back, see progress, configure). The primary action is always visible: start a workout, complete a set, finish.
- **Fixed chrome is minimal:** a sticky top bar, fixed bottom tabs, and the rest-timer bar during a workout. Nothing else floats.
- **Group with surfaces, not lines everywhere.** Use a white card (`--surface` with a 1px `--line` border and a `--r` radius) for an exercise or a tool panel. Inside a card, separate rows with hairlines. Never put a card inside a card.
- **Summary before detail.** Stats come first, then the chart, then the table, which sits inside a `<details>`.

### Typography

| Role | Face | Size / line-height | Weight | Case & tracking | Source |
|------|------|--------------------|--------|-----------------|--------|
| Screen title (`.bar-h`) | Barlow Condensed | 26px / 1.0 | 700 | UPPERCASE, +0.02em | Boostcamp, Ladder |
| Display (`.h-display`) | Barlow Condensed | 38px / 1.02 | 700 | UPPERCASE, +0.01em | Boostcamp |
| Section label (`.sec`, `.eyebrow`) | Barlow Condensed / Barlow | 17px / 12px | 600 | UPPERCASE, +0.07–0.08em | Boostcamp labels |
| Exercise name | Barlow Condensed | 22px / 1.1 | 600 | Sentence case | — |
| Data in inputs & stats | Barlow Condensed | 24–36px / 1.0 | 600–700 | `tabular-nums` in columns only | Hevy, MacroFactor |
| Body | Barlow | 16px / 1.4 | 400 | Sentence case | Strava, Hevy |
| Secondary / meta | Barlow | 13–14px | 400 | `--ink-3` color | — |

- **At most two families** (Barlow and Barlow Condensed). Don't add a third.
- **Capitals are for headings and labels only.** Never set a sentence or a button in all caps. Turkish capitals must use `lang="tr"` so that i becomes İ.
- **Numbers are the loudest text on a screen.** A logged weight is bigger than the exercise name's metadata.
- **No light weights** (Future's look doesn't fit a gym): the minimum is 400 for body and 600 for display.

### Color

| Token | Light | Dark | Job (and only this job) |
|-------|-------|------|--------------------------|
| `--accent` | `#1B5BD0` | `#5C9DFF` | Primary action, current tab, chart marks. **Our single accent**, like Strava's orange. |
| `--good` | `#16824A` | `#3CCB7F` | A completed set, progress. Hevy's green rows. Never used for buttons that only navigate. |
| `--bad` | `#C4332A` | `#FF7468` | Destructive actions and errors only. |
| `--bg` / `--surface` / `--surface-2` | cool greys / white | `#0F1216` / `#181C22` / `#212730` | Page, card, input wells. Tinted slightly blue, never pure grey. |
| `--ink` / `--ink-2` / `--ink-3` | `#14181D` / `#47515C` / `#5E6975` | `#EEF1F4` / `#B7C0CA` / `#8E99A5` | Primary, secondary, muted text. |
| `--plate-*` | 25 red, 20 blue, 15 yellow, 10 green, 5 white | same | **Only** for drawing weight plates (the plate calculator, the week-strip plates). Never for UI states. |

- **One accent per screen.** If two things on a screen are accent-blue, one of them should be a ghost button.
- **No gradients, glows or colored shadows.** Shadows appear only on the sheet and the toast.
- **Dark theme is designed, not inverted.** Dark surfaces step up in lightness (`bg` < `surface` < `surface-2`), the way Runna's dark UI does. Every color stays a token defined in both themes.
- **Contrast:** body text ≥ 4.5:1 and large numbers ≥ 3:1 in both themes. Check any new token before using it.

### Spacing

Use one scale and nothing in between: **4 · 8 · 12 · 16 · 24 · 32 · 48 px** (`0.25 · 0.5 · 0.75 · 1 · 1.5 · 2 · 3 rem`).

| Where | Value |
|-------|-------|
| Gap between page sections (`#view`) | 24px |
| Gap inside a section / card stack | 12px |
| Card inner padding | 12–14px block, 14px inline |
| Set-row gap / input gap | 8px |
| Side gutter | ≥ 16px (+ safe area) |
| Bottom padding of a scrolling view | tab bar + rest bar + 16px, so nothing hides under fixed chrome |

- **Spacing comes from layout `gap`**, not margins on children.
- **Tap targets are ≥ 44px**, and logging controls (set inputs and the check button) are **48px**. This is in line with the 42–52px range of the reference sites; gym hands are sweaty and in a hurry.
- **Radii:** 14px on cards, 10px on buttons and inputs, 18px on the sheet's top corners, 8px on small inline items (set chips, tooltips), and a full pill only for chips and the toast. No other values.

### Components (the patterns every new page reuses)

- **Primary button:** `--accent` fill, 48px tall, 10px radius, sentence-case label. **At most one per screen.**
- **Ghost button:** surface fill with a 1px `--line` border, for every other action.
- **Set row:** number · weight · reps · check (48px). A done row fills its inputs with `--good-soft` and the check turns solid `--good`. This is Hevy's pattern and it stays our signature.
- **Stat row:** three figures with labels underneath, separated by hairlines (Boostcamp and Strong's stats bands). Big number in display type, label in 13px `--ink-3`.
- **Section label:** uppercase condensed, tracked out, `--ink-2`, with an optional right-aligned count.
- **Sheet:** a bottom sheet for every detail, editor or confirmation. Never a centered modal.
- **Destructive confirmation:** a second tap on the same button, whose label changes to say what will happen. No browser dialogs.
- **Empty state:** a dashed outline box with a condensed heading, one sentence, and the one action that fills it.
- **Charts:** a 1px solid hairline grid, 2px lines, ≤ 24px bars with a 4px rounded top, accent marks only, text in ink tokens, a tooltip on hover or focus, and a table view in `<details>`.

### Copy

- **Turkish, short and active**, in the spirit of Strong: "Başlat", "Kaydet ve bitir", "Set ekle". Labels name what the lifter recognizes (kg, tekrar, set), not internal terms.
- **Put a reassurance line under the main action** where it removes doubt, as Runna and Future do ("Tamamlanmamış 3 set kaydedilmeyecek.").
- **Terms of art need a plain explanation the first time they appear** (for example 1TM → "tek tekrar maksimum").

### Don'ts

- Don't add a second accent hue, a gradient hero, or emoji section icons.
- Don't use plate colors for status, or status colors for decoration.
- Don't show a number without its unit (kg, tekrar, sn, dk).
- Don't let text truncate inside a set row or a stat; wrap it or shrink the label instead.
- Don't add a page that needs a desktop to make sense.

### Checklist for every new or changed page

- [ ] Works at 390px wide with no horizontal scroll; nothing hides under the tab bar or the rest bar.
- [ ] Exactly one primary (accent) action on the screen.
- [ ] Type uses only the roles in the table above; numbers use display type.
- [ ] Every color is a token, and the screen was checked in **both** light and dark themes.
- [ ] Spacing values come from the scale; tap targets are ≥ 44px (48px for logging).
- [ ] An empty state exists and points to the action that fills it.
- [ ] Destructive actions use the second-tap confirmation.
