# LGA Design System (`design.md`)

This document is the **single visual contract** for Le Good Anfitrión (LGA).
All new UI work must follow these rules by default.

---

## 1) Design Philosophy

### 1.1 Doodle-first UX
- Keep interfaces frictionless, fast, and focused on decisions.
- Prioritize completion over decoration.
- Prefer progressive disclosure for advanced controls.

### 1.2 Premium SaaS clarity
- Neutral surfaces first, color used semantically.
- Consistent spacing, borders, and interaction feedback.
- Zero visual noise and zero punitive language patterns.

### 1.3 Accessibility as baseline
- Dark and light mode are first-class.
- Text contrast must remain readable in all states.
- Keyboard, focus, and feedback states are mandatory.

---

## 2) Core Primitives (Tailwind)

### 2.1 Surfaces
- App background: subtle gradients only.
- Default cards:
  - `bg-white dark:bg-gray-800`
  - `border border-gray-200 dark:border-gray-700`
  - `rounded-xl`
  - `shadow-sm`
- Transparent/glass panels must include:
  - `backdrop-blur-md`
  - `border border-black/10 dark:border-white/10`

### 2.2 Text semantic roles
- Primary: `text-gray-900 dark:text-white`
- Secondary: `text-gray-600 dark:text-gray-300`
- Muted/meta: `text-gray-500 dark:text-gray-400`

### 2.3 Border language
- Structural: `border-gray-200 dark:border-gray-700`
- Soft inner: `border-black/5 dark:border-white/10`
- Semantic only when needed (success/info/error).

---

## 3) Typography & Contrast (Strict)

### 3.1 Forbidden patterns
- **Never** use `font-black` on small labels (`text-xs`, `text-[10px]`, `text-[11px]`).
- Avoid low-contrast text over translucent dark layers like `bg-black/20` unless validated.

### 3.2 Label standard
- Labels/meta headings must use:
  - `font-semibold` or `font-bold`
  - `uppercase` (when appropriate)
  - `tracking-wide` or `tracking-wider`

### 3.3 Contrast minimum
- Target minimum contrast ratio: **4.5:1** for normal text, including Dark Mode.
- If contrast is borderline, raise text luminance first (not saturation).

---

## 4) Interactive Elements

### 4.1 Mandatory interaction contract
All clickable elements must include:
- `cursor-pointer`
- `transition-all duration-200`

Disabled controls must include:
- `disabled:opacity-60`
- `disabled:cursor-not-allowed`

### 4.2 Button patterns

#### Primary
- `bg-indigo-600 hover:bg-indigo-700 text-white`
- `rounded-xl px-4 py-2.5`
- `font-semibold`

#### Secondary
- `border border-black/10 dark:border-white/10`
- `bg-white hover:bg-gray-50 dark:bg-gray-800 dark:hover:bg-gray-700`
- `text-gray-700 dark:text-gray-200`
- `rounded-xl`

#### Danger (non-punitive)
- Avoid saturated punitive red blocks.
- Prefer soft danger styling with clear guidance.

### 4.3 Micro-interactions (Premium requirement)
On hover for important cards and primary buttons:
- add subtle lift: `hover:-translate-y-0.5` (or `hover:translate-y-[-2px]`)
- combine with subtle elevation: `hover:shadow-md`
- keep transitions soft and fast (`duration-200`)

---

## 5) Empty States: “The Helpful Guide”

Every empty state must include:
1. **Narrative visual slot**
   - Reserved area for minimal illustration/iconography.
2. **Empowering copy**
   - Action-oriented and supportive, never blaming.
3. **Single primary CTA**
   - One clear next step.

### Empty state anti-patterns
- No multiple competing CTAs.
- No dead-end text (“No data”) without an action path.

---

## 6) Error States (Non-punitive)

### 6.1 Visual style
Use soft containers, not aggressive red blocks:
- `bg-red-50 dark:bg-red-900/20`
- `border border-red-200 dark:border-red-800/60`
- `text-red-700 dark:text-red-200`

### 6.2 UX rule
- Always include a one-click resolution when possible:
  - retry, fix input, reconnect, or copy support detail.
- Error copy must explain what happened and what to do next.

---

## 7) Loading Strategy

### 7.1 Preferred loading pattern
- **Skeleton screens are mandatory by default** for loading content sections.
- Use `animate-pulse` with realistic content shapes (title, lines, media blocks).

### 7.2 Spinner policy
- Spinners are secondary and only valid for compact inline actions (e.g. button submit state).
- Never replace full content areas with spinner-only placeholders.

---

## 8) Component Patterns

### 8.1 Module card pattern
- Header (title + context)
- Body (main interaction/data)
- Footer (single primary action + optional secondary)
- Keep hierarchy clean and avoid duplicate labels if icon/value already provides context.

### 8.2 Modal pattern
Backdrop:
- `fixed inset-0 z-[120]`
- `bg-black/55 backdrop-blur-md`

Dialog:
- `rounded-2xl`
- `border border-black/10 dark:border-white/10`
- `bg-white/95 dark:bg-gray-900/95`
- `shadow-sm`

Accessibility baseline:
- `role="dialog"`
- `aria-modal="true"`
- `aria-labelledby`
- Escape closes modal

---

## 9) Responsive Contract

- Mobile-first always.
- No horizontal scroll in core flows.
- Row layouts with long text must use:
  - container: `min-w-0 flex-1`
  - text: `truncate`
- On small screens, controls can wrap into a second line while preserving action visibility.

---

## 10) AI Coding Directives (Absolute)

When generating UI code for LGA, the assistant must:
1. Use Tailwind utilities first; avoid ad-hoc CSS unless unavoidable.
2. Follow this document as source of truth.
3. Enforce typography and contrast rules (including 4.5:1 in Dark Mode).
4. Use skeletons for loading blocks (`animate-pulse`).
5. Apply premium micro-hover behavior on key interactive elements.
6. Build empty/error states with actionable guidance.
7. Keep progressive disclosure and low cognitive load as default behavior.

---

## 11) AI Feature Cards (Single Visual Pattern)

Any feature powered by AI must use the `MagicCard` component as its outer shell. This is the shared visual DNA between the landing demo and the real app:

- **Planificador IA** (event plan generation) → `colorVariant="purple"`
- **Modo Rompehielos** (icebreaker generation) → `colorVariant="orange"`
- Any future AI feature card → pick `"blue" | "purple" | "orange"` to differentiate, but always use `MagicCard`.

**Pattern:**
- Base component: [frontend/src/screens/dashboard/components/ui/magic-card.jsx](frontend/src/screens/dashboard/components/ui/magic-card.jsx) — pure presentational, no Supabase.
- Shared wrappers: `PlannerIACard`, `IcebreakerCard` (when worth it) in `frontend/src/components/dashboard/presentational/`.
- Props contract: `{ title, subtitle, icon, colorVariant, onClick }`. Keep icons minimal (usually `"sparkle"`). Subtitle adapts to state (empty / loading / has-data).

**Why:** unifies the "there's AI here" visual signal across the product. A user who sees the gradient blob + asymmetric border instantly knows it's an AI feature. The landing and the private app share the exact same aesthetic — no dissonance when the user signs up.

**Do NOT:**
- Create custom AI feature cards from scratch with Tailwind.
- Use `bg-indigo-50` banners with internal buttons for AI features. That's legacy and has been replaced.

---

## 12) Simulator Convention (Public Landing)

Any component on the public landing that **mocks or previews the real product UI** must be wrapped with a subtle 3D tilt on `lg+` screens:

```
lg:[transform:perspective(1400px)_rotateY(-6deg)_rotateX(2deg)]
lg:hover:[transform:perspective(1400px)_rotateY(-2deg)_rotateX(1deg)]
transition-transform duration-500 ease-out
```

- Tilt strength varies by importance: hero widget uses `rotateY(-6deg)`; full-page simulator (InteractiveDemo) uses `rotateY(-3deg)` (subtler because it's larger).
- Never apply tilt below `lg` (mobile must be flat for readability).
- Hover reduces the tilt toward zero for interactivity.

**Why:** gives a clear visual signal that "this is a preview, not the real app". Users don't confuse the showcase with live data. Adds premium depth without overwhelming.

**Current simulators:**
- `ModuleShowcaseCard` in hero right column.
- `InteractiveDemo` MockAppShell in #landing-demo-section.

**Exception — motion scenes (§14):** two-person narrative scenes (`components/motion/*Scene.jsx`, e.g. `AllergyScene`) are diagrams of a relationship, not a preview of one screen. They are **never tilted**. `ModuleShowcaseCard` and `InteractiveDemo` keep their tilt.

---

## 13) Third-Party Embed Chrome Masking

When embedding a third-party iframe (Google Maps, YouTube, etc.) as background decoration, the chrome injected by that third party ("Open in Google Maps", attribution, fullscreen buttons) must be masked:

- Add a solid bottom strip `absolute bottom-0 left-0 right-0 h-20 bg-white dark:bg-gray-900 pointer-events-none` BEFORE the fade gradient.
- Then overlay the aesthetic fade `bg-gradient-to-t from-white via-white/85 to-transparent`.

**Why:** cross-origin iframes can't be fully styled; strip + gradient guarantees the UI is ours, not Google's. Applied in `event-detail-view.jsx` hero cover.

---

## 14) Motion

Full rationale: `docs/superpowers/specs/2026-12-11-motion-ui-marca-design.md`.

**Core idea — “what one person cares for, the other notices”.** Motion is a brand device, not decoration. Every scene shows cause and effect **between two people** (guest ↔ host). Visual signature: a small pill that **travels** from one card to the other along a line.

**Truthfulness rule (mandatory).** Every step of a scene must be something LGA actually does. No invented features (no “seen” receipts, no “Bizum ✓” per guest, no automatic reminders). The scene's header comment lists each step with its real source in the code. Verify each step by **tracing the data**: what writes it, where it is stored, and which screen shows it to the host. An i18n key or a similarly named function is not proof — `AllergyScene` once showed a host health alert that the dashboard never displays.

### 14.1 Tokens

| Token | Value | Use |
|---|---|---|
| `ease-lga` (`--ease-lga`) | `cubic-bezier(0.22, 1, 0.36, 1)` | Default easing for scenes. No bounce. |
| fast | 150–200 ms | Hover, pill fade in/out |
| medium | 300–500 ms | Chip, row and text state changes |
| travel | 900–1100 ms | Pill travelling between cards |
| reading pause | ≥ 3 s | Rest frame before the loop restarts |

Signal colours: **amber** = “someone needs something”; **emerald** = “resolved”. Never red — except product status colours a scene reproduces as-is (truthfulness rule), e.g. the red «No» pill.
Time-jump markers («Más tarde») are neutral grey: they narrate time, they are not a signal.

### 14.2 Scene player (`components/motion/useScenePlayer.js`)

```
useScenePlayer(durations, { loop = true, threshold = 0.4, restStep = last, externallyPaused = false })
→ { containerRef, step, playing, userPaused, reducedMotion (null until known), canPlay, togglePause(), pause() }
```

- **First render = rest frame** (`restStep`). Prerendered HTML contains the complete, visible scene; never hide public content at `opacity: 0` waiting for JS.
- Reduced-motion preference starts as `null`; no rewind until it is known (avoids rest → 0 → rest flashes).
- Plays only while ≥ 40 % of the scene is on screen; when that much cannot fit (a scene taller than the screen ÷ 0.4, e.g. landscape phones), it plays once it fills ≥ 80 % of the screen. Stops off screen.
- `prefers-reduced-motion: reduce` (also when it changes live): rest frame, no playback, no pause button (`canPlay = false`).
- Visible pause control: `ScenePauseButton` (`aria-pressed`, secondary button style, focus ring) — WCAG 2.2.2.

**Picture scenes vs interactive scenes.**
- Picture scenes (e.g. `AllergyScene`): the canvas gets `role="img"` + a translated `aria-label` that narrates the scene; the pause button sits outside it. Container: `motion-reduce:[&_*]:!transition-none`.
- Interactive scenes (e.g. `ModuleShowcaseCard`): real controls stay real — no `role="img"`. The player only gates autoplay (on screen, not reduced, not paused, not hovered); touching a control pauses autoplay. Its pause control can be an existing element (the “Auto” badge).

### 14.3 Rules

- **One scene per landing section.**
- All copy through `t("literal_key")` (the public-locale split only detects literal keys); character names are translated keys too.
- Text that is the payoff of a scene must never be truncated at any width or language: shorten copy or drop secondary labels to an icon on narrow layouts.
- **`animate-in` / `fade-in` / `slide-in-from-*` (tw-animate-css) are forbidden on prerendered public content** — they start at opacity 0 and can delay LCP. They are fine in the app (modals, dashboard, toasts).
- No new JS libraries on the landing. framer-motion stays in the screens that already load it.

### 14.5 Landing scenes and shared rules (phase 2)

| Scene | Component | Landing section |
|---|---|---|
| The allergy that arrives | `AllergyScene` | `#dos-mundos` |
| Nobody chases anybody | `RsvpScene` | `#como-funciona` |
| Fair shares | `ExpensesScene` (takes `language`) | `#caracteristicas` |
| The planner thinks with you | `PlannerScene` (one card, no connector) | `#alternativas` |

- **The travelling pill means “saved in the event”, not “seen live”.** Nothing in LGA updates the host's screen in real time. When the effect shows up on the other card, a **“Later”** marker (`motion_rsvp_later`) appears *before* anything changes there, so the scene never implies live sync.
- **Copy the product's colours exactly** for anything the product draws (status badges, KPI tiles, buttons, WhatsApp green). The “never red” rule applies only to the scene's own signals (pill, line, markers); a product “No” count stays red.
- **Reuse product i18n keys literally** for every label the product shows. `motion_*` keys are only for narration (eyebrow, caption, `aria-label`, markers) and for example content (names, dishes, amounts' descriptions).
- **Money** goes through `formatSceneMoney(value, language)` (`scene-money.js`), the same locale map as the product: never hand-written figures.
- **Fixed cast** (`motion_cast_*`, translated per language): Marta hosts; Laura, Pau, Ana, Leo, Inés, Julia and Álex are guests; the event is “Cena en casa”. A guest who pays is a confirmed guest.
- **Shared pieces:** `SceneFrame` (figure, eyebrow, caption, `role="img"` canvas, pause button) and `SceneConnector` (line + travelling pill). New scenes use both; never copy their markup.
- **Overlays stay inside the card** (`absolute`, `aria-hidden`), never `fixed` — e.g. the AI loader in `PlannerScene`.
- **One thing changes at a time.** Swaps of panels or rotating texts fade out before the next fades in; a cross-fade leaves two layers half-visible.
- Labels that the product lets wrap (KPI tile labels) wrap in the scene too; only names and secondary lines use `truncate`.

### 14.4 Reduced-motion policy (global)

- `styles.css`: under `prefers-reduced-motion: reduce`, every animation and transition on the site (dashboard included) is cut to `0.01ms`.
- framer-motion: `<MotionConfig reducedMotion="user">` wraps `DashboardScreen` and `PublicRsvpScreen` — **not** `App.jsx`, so framer never reaches the landing bundle.
