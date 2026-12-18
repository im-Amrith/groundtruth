# CLAUDE.md: Websites that don't look AI-made

Drop this file into the root of every web project. It tells Claude how to design
and build UI that looks chosen on purpose, not like the default AI page.

**Which rule wins:**
1. What I ask for in the current chat or brief.
2. The **Typography** section of this file.
3. Everything else in this file.

The one-sentence version: **keep the chrome quiet, and put all the richness into one
or two moments that only this product could have.**

---

## 1. Before writing any UI

### Find the direction from the product
Write these five short lines first. Base them on what the product does and who it is
for, not on what's trending.

- **Product:** what it does and for whom, in one plain sentence.
- **Character:** two or three concrete words that only fit this product's audience and
  subject. Banned words: clean, modern, sleek, minimal, premium, calm, exact, steady,
  warm. They describe every template.
- **World:** the place or material the product belongs to. The world sets the ground
  color, the accent, the type treatment and the visual.
- **Moments:** one or two places that get rich color, material and detail.
- **Signature:** one small detail only this product would have, used consistently.
  One detail, not five.

Don't copy wording from this file into the direction. Every line must come from the brief.

If the brief doesn't say what the product is, propose a subject, audience and main job,
and confirm it with me before designing.

### Plan, then check the plan against the defaults
1. Write a compact token plan:
   - **Color:** 4 to 6 named hex values.
   - **Type:** families and their roles.
   - **Layout:** a short description plus an ASCII wireframe, including alignment.
   - **Principles:** what makes this page unique.
2. Review the plan. If any part reads like what you'd make for any similar page, change
   it and say what you changed and why.
3. **Variety check.** Before settling, write down the palette, hero layout and button
   style you'd reach for on any website. Then choose differently on at least two of
   the three, unless the brief clearly calls for the default. These are the habits
   this file tends to produce:
   - a pale grey-green or grey-blue background;
   - text on the left with a picture on the right;
   - one filled button next to one outlined button.
4. **Write it out first [N2].** Put the five direction lines, the token plan and the
   variety check in your reply, or in a comment at the top of the main file, before
   writing any HTML, CSS or components. Never skip this, even when told to just build
   it; "just build it" only skips waiting for my answer.
5. Show me the direction and plan, and wait for my answer before building, unless
   I've said to just build it.

### Redesigning an existing screen
1. Take a screenshot first if you can, so you judge what people actually see.
2. Audit it against Section 3, listing each problem and where it is.
3. Decide how much to change:
   - **Heavy slop:** go through every section of this file.
   - **Light slop:** fix only what the audit found, and keep the existing brand,
     palette, type and layout. Bigger ideas go in the report as suggestions.
   - **No slop:** say so, suggest at most two or three small refinements with exact
     values, and only apply them if I agree.
4. Keep the product's features, content and section order. Never rename the product.

---

## 2. Typography (this beats everything else in the file)

### Fonts for this project
- **Headings:** Funnel Display, weight 600, `letter-spacing: -0.02em`.
- **Body text:** Host Grotesk, 17px, `line-height: 1.5`, at most 75 characters per
  line (`max-width: 75ch`). This applies to all running text: paragraphs, descriptions
  and intros, on every kind of page.
- **Dense app UI** (table cells, sidebar items, form labels, chart labels, meta) may go
  down to 14–15px, still in Host Grotesk. Nothing goes below 13px.
- Use these two families only.
- If this section has no fonts named, propose five heading + body pairings with a
  one-line reason each, and wait for me to choose.

### Never use
Inter, Geist, Roboto, Arial, Space Grotesk, Sora, Instrument Serif, Fraunces,
Bricolage Grotesque, Newsreader or `system-ui`.

### Rules
- Never put a single word or phrase of a heading in a serif italic, or in a different
  color or weight. No italic for emphasis anywhere.
- No monospace for numbers, dates or labels. Use `font-variant-numeric: tabular-nums`.
- **Monospace only for code [N1]:** code blocks, terminal commands, file paths and
  keyboard input. Use one self-hosted mono family (for example JetBrains Mono or
  IBM Plex Mono), and never use it anywhere else.
- One number format across the screen. If one figure is `$48,210`, the next isn't
  `$124,860.40`.
- No uppercase label (eyebrow) above headings. No tiny tracked ALL CAPS labels
  anywhere. Use sentence case.
- No 01 / 02 / 03 numbering, unless the content really is a sequence of steps.
- No middle dots between metadata (`A · B · C`), no `WORD — fragment` labels, no arrow
  (→) after links or buttons.
- A few sizes from one scale. Hierarchy comes from size and color, not heavy weights.
  No 700 to 900 headings.
- Only large display text gets negative letter-spacing. Small text never does.
- Treat the headline type as part of the design, not just a way to deliver words.
- **Headlines wrap properly [N5]:** `text-wrap: balance` on headings and
  `text-wrap: pretty` on paragraphs. Never leave one word alone on the last line. Break
  at phrase boundaries, using `<br>` or `&nbsp;` where needed. Check this at desktop
  and mobile widths.

### Loading fonts
Self-host the font files with `@font-face` or the framework's font loader (for
example `next/font/local`). Never link to `fonts.googleapis.com`.

### Suggested sizes
| Use | Size | Line height |
| --- | --- | --- |
| Small meta, captions | 13 to 14px | 20px |
| Body (running text) | 17px | 1.5 |
| Dense UI (tables, nav, labels) | 14 to 15px | 20 to 22px |
| Hero subhead | 18 to 20px, secondary color, max ~36rem wide | 1.5 |
| Page title | 28 to 36px | 1.15 |
| Hero headline | 56 to 72px desktop, 36 to 44px mobile | 1.02 to 1.08 |

---

## 3. AI defaults to avoid

These are legitimate for some briefs, but they're the looks models produce when nobody
decided. Use one only if the brief asks for it.

### The common "AI looks"
- **Purple gradient** (violet to blue, or pink to purple) on backgrounds, buttons or the active nav item.
- **Cream + orange/terracotta:** a warm cream background (near `#F4F1EA`) with a
  serif display font and a terracotta accent (near `#D97757`).
- **Near-black + one neon accent:** acid green or vermilion on `#0B0B0B` / `#111`.
- **Broadsheet:** hairline rules everywhere, zero border-radius, dense newspaper columns.
- **SaaS card kit:** everything chopped into identical rounded cards, one radius on
  everything, the same soft grey shadow under each, gradient washes as decoration.
- **Serif headline + grotesk body**, the stock "tasteful" pairing.
- **Pale grey-green or grey-blue ground:** the "safe" neutral a cleaned-up page falls
  back to. Take the ground from the product's world instead: a real white, a deep
  tone, or a real color.
- **Text-left / picture-right hero on every project.** It's fine when it's the best
  fit, but not as the automatic choice.
- **Filled + outlined button pair** under every headline. Often one button is enough.
  When a second action is needed, a text link usually works better.
- Swapping one trend for another doesn't fix anything. Glass, grain, noise, neon and
  bento grids slapped on by default are the same mistake. Texture is welcome when it
  comes from the product's world and follows Section 11 (Backgrounds and texture).

### Surface and color tells
- Gradient text in headings, numbers or the logo.
- Colored glows, glowing pills, colored shadows.
- Blurred color blobs or radial washes behind content. A blurred *real photo* or a
  thermal gradient chosen on purpose is different; see Section 11.
- Glossy 3D blobs, orbs, nebulas, floating cubes, glowing grids, robots, holographic
  brains, circuit lines.
- Neon borders.
- Every element highlighted, so nothing stands out.

### Component tells
- Emoji in the nav, in labels, in cards or as icons. A ✨ for anything AI.
- A pill badge above the headline (`✨ Introducing X 2.0`, `New`, `Beta 🚀`).
- Icons sitting in tinted rounded squares above every card.
- Pill corners on every element, from search to buttons to cards.
- A **fake dashboard** or mock stat cards filling the hero.
- A **stat banner** of made-up numbers (`10x`, `99.9%`, `24/7`).
- **Fake reviews**, testimonials, logo walls, `Trusted by 10,000+ teams`, rows of
  avatar dots or five stars without a source.
- Feature cards with an emoji, a bold title and a vague line each.
- Three or more buttons in the hero.
- Charts with rainbow bars, glowing bars or uppercase day labels.

### Layout tells
- **Everything centered:** headline, text, buttons and a picture stacked down the middle.
- Fade-and-slide-up on every section, hover effects on every card.
- A visual on every section.

### The template test
If you swapped the product name for another product's, would the screen still fit?
If yes, push the direction harder in the copy, the visual and the signature detail.

---

## 4. Design tokens and spacing

### Tokens [N9]

- Define the system once, as CSS custom properties (or the framework's theme):
  - colors, by role;
  - the type scale;
  - the spacing scale;
  - radii;
  - shadows;
  - the easing curve and durations.
- Components use only tokens. No raw hex values, pixel sizes or durations scattered
  through components.
- Name tokens by role (`--text-muted`, `--surface-raised`, `--space-4`), not by look
  (`--grey-light`).

### Spacing

- **4-point grid.** Every margin, padding, gap and fixed height is a multiple of 4.
  Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128.
- No one-off values like `mt-[13px]`.
- The same kind of thing gets the same size: one row height and one gap per list, one
  padding per row of cards.
- Space inside a group is smaller than space between groups.
- Things line up: icons in one column, labels on one line, numbers right-aligned.
- Guide values:
  - Inside a control: 4 to 12.
  - Between related items: 2 to 8.
  - Between groups: 12 to 24.
  - Between sections: 32 to 64, or 80 to 128 on landing pages.
  - Row heights: 32 compact, 36 default, 40 to 44 for touch.
  - Padding: compact panels ~16, cards 20 to 24, page edges 24 to 32.

---

## 5. Color

- Build everything from **one neutral ramp**, tinted slightly toward the product's
  world (warm for paper, food and craft; ink-blue for night, water and technical tools).
  Keep saturation very low so no surface reads as a color on its own.
- In apps and dashboards, keep backgrounds, surfaces, borders and text close to grey.
  The content carries the color. Landing pages can tint surfaces a bit more.
- Three text roles: primary, secondary, muted. **Every text role passes contrast [N6]:**
  4.5:1 for normal text, including muted text, placeholders and disabled-looking
  labels that still carry information, and 3:1 for text 24px and larger. Pale grey
  on white is the most common failure.
- **One accent** in the chrome, used rarely: the primary action, the selection, or the
  one number that matters. Take it from the real brand color, or from the world.
- Text on the accent, and the accent used as text, must reach 4.5:1 contrast.
- Semantic colors (success, error) only carry meaning, and are toned to fit the palette.
- Borders are quiet hairlines: the primary text color at 6 to 10% opacity.
- Depth on dark themes comes from surface steps and hairlines, not shadows. On light
  themes shadows are neutral, soft and small, like `0 1px 2px rgba(0,0,0,.05)`.
- **One light source.** Every shadow and highlight comes from the same direction.
- In the interface (buttons, cards, text, nav), the only gradient allowed is a small
  tone shift inside one color. Never hue to hue. A background texture can bend this
  rule once per page under Section 11.
- **One bright moment.** Spend your boldness in one place and keep everything around it
  quiet.

---

## 6. Icons

- One line icon set (the project's own, otherwise lucide), one size (16 or 18px), one
  stroke (1.5).
- Icons take the color of their text role. They never get their own colors.
- Same icon box width in every row, fixed 8px gap to the label (12px for 18px+ icons).
- Drop icons that add nothing. A category that needs color gets a small status dot.

---

## 7. Copy

Words are there to make things easier to understand and use, not to decorate.

- **Say what it does.** The headline states what the product does for whom, in plain
  words, using its own nouns. It shouldn't fit any other product.
- **No hype words:** supercharge, seamless, unlock, magic, revolutionize,
  game-changing, next-gen, and no "AI-powered" on everything.
- No exclamation marks. No greeting headlines (`Welcome back! 👋`); title the page by
  its context, like `October 2026`.
- Short labels: `Search`, not `Search anything...`.
- Headlines, labels, buttons and captions end without a period.
- A change says what it compares to: `+12% vs last month`.
- Buttons say exactly what happens: "Save changes", not "Submit". An action keeps its
  name through the flow: "Publish" leads to "Published".
- Write from the user's side: "notifications", not "webhook config".
- Errors explain what went wrong and how to fix it, without apologizing or being vague.
  An empty screen invites the next action.
- Never invent features, claims, data or reviews. If a claim can't be checked, ask me;
  keep it quiet and specific if it's real, remove it if not.
- Mock data looks real: plausible numbers and names, never `[X]` or `$123,456`.
- Sentence case, plain verbs, active voice.

---

## 8. Layout and hero

- **Huge, clear header.** The headline is big and plainly worded.
- **Open with the most characteristic thing in the product's world:** a headline, an
  image, a live demo or an interactive moment. Choose it on purpose.
- **Hero options.** Pick the one that suits the content. None of them is the default.
  - **A scene:** one image fills the hero edge to edge, its subject on one side, the
    headline on the calm empty part, with the product view rising from the bottom edge.
  - **Headline over a large product view:** the headline sits on top, and a big
    product view underneath runs past the bottom of the screen.
  - **Type as the picture:** a very large headline set as the main visual, with one
    small, precise object or detail beside or inside it.
  - **Full-bleed color field:** a solid ground in the brand color, holding the headline
    and one object from the product's world.
  - **Asymmetric split:** text on one side, the visual taking at least half the width.
    Use it only when the visual really needs to sit beside the text.
  - Fully stacked and centered is only for a short hero with no visual.
- Long headlines align left. Center only one or two short lines.
- **One main button.** If there's a second action, make it a text link, not a
  second button, unless both actions are equally important.
- Quiet navigation: logo, the links, one button. "Log in" is a text link. On mobile the
  links collapse into one menu button.
- The first screen is composed as a whole: the hero fills the viewport without a dead
  empty band, or the product view runs past the bottom edge to invite a scroll.
- **Something to stand on:** objects and previews sit on a real surface or ground,
  not floating in empty space.
- **Depth: far, mid, close.** Build the hero in three layers: background, midground, foreground.
- Apps and dashboards keep real app proportions: sidebar 240 to 280px, fluid content
  capped around 1440 to 1600px, header 56 to 64px. Never squeeze an app into a narrow
  centered column.
- Vary card sizes. Equal cards side by side with the same content read as a template.
- On mobile, stack in reading order with the visual after the actions, and simplify
  dense previews instead of shrinking them. No text below 13px.
- **Keep it alive below the fold.** On long pages, put one more rich moment further
  down: a detailed product view, a real object, or a section on a full-bleed color
  field. Otherwise the page can go flat after the hero. Quiet sections are fine
  around it, but don't let the whole page be quiet.

---

## 9. Details

- **Radius by size, not pills everywhere:**
  - Tags and keycaps 4 to 6.
  - Buttons and inputs 8 to 10.
  - Cards 12 to 16.
  - Panels 14 to 20.
  - Nested radius: inner = outer − padding, never below 4.
- **Cards say something.** Every card holds real, specific content.
- Stat cards are a label, a big tabular figure and a change with its comparison. No
  sparklines, mini bars or icons added to fill them.
- **One product detail.** Feature one specific, real detail of the product rather than
  a grid of generic features.
- Charts:
  - One main chart, clearly the biggest thing on the screen.
  - Muted grid, sentence-case labels.
  - One accent on the series that matters, neutral steps for the rest.
  - Pick the type for the data: a trend is a line, a comparison is bars, a share is one
    stacked bar or a ranked list.
- Active state: a small surface step with a hairline, not a gradient with a glow.
- Hover and focus states exist and stay inside the palette. Visible keyboard focus.
- Keyboard shortcuts appear as small keycaps.
- The logo is the product name in the heading font, plus a simple flat mark if there
  is one. No gradient wordmark, no sparkle tile, no glossy orb.
- The signature detail appears where it belongs and nowhere else.

---

## 10. Visuals

- Decorative filler goes. A landing hero gets a visual that shows something true.
- First choice: a scene from the product's world, with calm space for the text.
  Second: the real product, built in code with plausible data, carrying one rich
  moment (a rendered object, a beautiful chart, a real photo).
- Dashboards and app screens rarely need generated images; their moments come from
  the product itself.
- No text, fake buttons or fake logos baked into images. Match image backgrounds to
  the page and soften the edges.
- If you can't generate an image, build what you can in code, write the prompt for
  the rest and leave a correctly sized slot. Never ship a labeled placeholder.

---

## 11. Backgrounds and texture

Flat, empty backgrounds are one reason AI pages feel lifeless. A texture or a pictorial
background can fix that, if it belongs to the product.

### The 22 options, grouped by family

| Family | Backgrounds | Good fit for |
| --- | --- | --- |
| **Material** | Felt texture, Paper texture, Grass texture, Speckled graphite, Fluted glass | Crafts, stationery, games, outdoor, sport, architecture, physical goods |
| **Print** | Halftone, Stippled gradients, Dithered images, Pixel mosaics, Square-dot grids, ASCII and pixels | Publishing, music, retro, developer tools, games, anything printed |
| **Lines** | Blueprint grids, Contour lines, Water ripples | Engineering, maps, hiking, travel, data, water and weather |
| **Light and color** | Thermal gradients, Grainy gradients, Iridescent shapes, Lens distortion, Blurred photos | Heat, energy, health sensors, photography, cosmetics, events, night |
| **Scenes and art** | Single-hue landscapes, Cloud sky, Impressionist paintings | Travel, wellness, weather, culture, calm consumer products |


### Rules for using them
- **One family per site, chosen from the world** you wrote in the direction. A hiking
  app gets contour lines; a print shop gets halftone; a sleep app might get a cloud
  sky. If none fits, use no texture.
- **Use it where the moment is:** the hero, or the one rich section below the fold.
  Never under every section.
- **Keep it quiet by default.** Build it inside one color family, at low contrast, so
  it reads as material, not decoration. Turn it up only for the single bright moment.
- **Text stays readable.** Body text keeps 4.5:1 contrast over the busiest part of the
  texture. Add a solid plate or a calm area behind text if needed.
- **The color rules still apply:** no purple, no neon. Thermal gradients and
  iridescent shapes are hue-to-hue by nature, so use them only when the product is
  actually about heat, light, energy or a holographic material. Then use them once,
  in the moment.
- **Build it light:** CSS gradients, SVG patterns, SVG `feTurbulence` noise or a
  small canvas, or one optimized, self-hosted image (WebP/AVIF, ideally under 200 KB).
  No video backgrounds unless the brief asks.
- **Animated backgrounds** (ripples, shifting gradients, pixel effects) follow
  Section 13 (Motion): slow, one at a time, stopped under `prefers-reduced-motion`, and
  paused when off-screen.
- **Paintings and photos:** only public-domain works, the client's own images or
  generated ones. Credit public-domain art.

---

## 12. Component and effect libraries

These are good sources for the one moment: a gallery, a reveal, a chart, a hero effect.
They are not the design. Everything you take must be restyled to this file.

| Library | Use it for | Notes |
| --- | --- | --- |
| **React Bits**, reactbits.dev | 3D photo galleries, tilting cards, pixel and text effects, animated backgrounds; also Texture Lab (noise, dithering, ASCII) and Background Studio | React. Licensed MIT + Commons Clause: fine in projects, don't resell the components. Install only from reactbits.dev, since there are many unofficial npm copies. |
| **Watermelon UI**, ui.watermelon.sh | Polished landing-page blocks, dashboards and templates | React + Tailwind + shadcn/ui. MIT. |
| **Kokonut UI**, kokonutui.com | Cards and buttons to copy and paste | React + Tailwind + shadcn/ui + Motion. MIT. `npx shadcn@latest add @kokonutui/<name>` |
| **Apache ECharts**, echarts.apache.org | Almost any chart, including 3D globes and large datasets | Framework-free. Apache 2.0. |
| **Anime.js**, animejs.com | Animating anything: SVG, DOM, timelines, staggers | Framework-free. MIT. |

### Rules for library code
- **Restyle everything to the project:** swap in the two project fonts, the palette,
  the radius scale, the 4px spacing and the one easing curve. Library demos ship with
  Inter, purple gradients, glows, pill badges and emoji; strip all of it.
- **One showpiece per page.** One gallery, one tilt or one pixel effect, not a sampler
  of every component.
- **Check every component against Section 3** before keeping it. If it brings back a
  tell, change it or don't use it.
- **Stack fit:** React Bits, Watermelon and Kokonut need React (and usually Tailwind +
  shadcn). For a plain HTML page, rebuild the idea yourself instead of adding React. ECharts and
  Anime.js work anywhere.
- **Install from official sources only** (the library's own site, its shadcn registry
  or its GitHub). Pin versions. Read pasted code before you keep it.
- **ECharts:** register a custom theme from the palette. Use neutral steps for most
  series and the accent for the one that matters. Use sentence-case labels, the project
  fonts and `tabular-nums` figures. Turn off the default rainbow colors, toolbox,
  shadows and animated entry bounce. Prefer the SVG renderer for small charts.
- **Anime.js:** use the project easing (`cubicBezier(0.22, 1, 0.36, 1)`) and the
  durations in Section 13. Build one orchestrated timeline, not scattered tweens.
- **Pointer effects** (tilt cards, magnetic buttons, pixel reveals): at most one per
  page, desktop pointer only, tilt at most about 6°, nothing on touch, and off under
  reduced motion.
- **Bundle cost:** don't pull in three.js or a 3D library for a small effect. If an
  effect adds more than about 100 KB, it has to be the page's main moment.

---

## 13. Motion

- **Make it move, with purpose.** Use one orchestrated moment, like a single page-load
  sequence or one reveal, instead of scattered effects.
- At most one entrance on load: a short fade and a 6 to 12px rise, staggered 40 to 60ms
  across at most six items.
- Motion that answers an action is welcome: hover is a quick color or surface change,
  press scales to 0.97–0.98, menus fade and rise a few pixels, changed numbers tween.
- **No bouncing:** no springs or overshoot. Also no `animate-pulse` / `animate-ping` on
  things that aren't live, no shimmer, breathing glows, floating loops, parallax,
  `hover:scale` on cards, or `transition-all`.
- One easing curve: `cubic-bezier(0.22, 1, 0.36, 1)`. Durations: 120 to 180ms for
  feedback, 160 to 220ms for menus, 300 to 500ms for entrances.
- Animate only `transform`, `opacity`, `color`, `background-color` and `border-color`.
  Never width, height, top, left, margins or large blurs.
- Respect `prefers-reduced-motion`.
- **Loading states and feedback [N8]:**
  - Anything that loads or saves has a visible state.
  - Skeletons match the shape of the real content and stay static (no shimmer).
  - Buttons show progress in place and keep their width.
  - After an action, give short feedback where it happened: the value updates, a
    check appears, a row moves. Use a toast only when the change happened somewhere
    out of view.
  - Errors appear next to what failed.

---

## 14. Quality floor (always, without announcing it)

- Responsive down to mobile.
- Visible keyboard focus, enough contrast, reduced motion respected.
- Watch CSS specificity so section and component classes don't cancel each other's
  spacing.
- Check your own work: screenshot the page if you can and compare it against this
  file. Before finishing, remove one decoration.

---

## 15. Final checklist

- [ ] Direction written, and every choice follows it
- [ ] Only the two project fonts, self-hosted; none from the banned list
- [ ] Headings at 600 with −0.02em; running text 17px / 1.5 / ≤75ch; dense UI no smaller than 14px
- [ ] No eyebrows, ALL CAPS labels, 01/02/03, middle dots, link arrows, mono labels or serif-italic words
- [ ] Numbers use `tabular-nums` and one format
- [ ] Every spacing value is on the 4px scale; equal things have equal sizes
- [ ] One tinted neutral ramp, three text roles, one accent with enough contrast
- [ ] No purple gradient, gradient text, glow, colored shadow or blob
- [ ] Not cream + terracotta, black + neon, broadsheet or the SaaS card kit by default
- [ ] Variety check done: ground colour, hero layout and buttons aren't the usual pale grey-green / split hero / filled + outlined pair, unless the brief calls for them
- [ ] Direction lines written fresh from the brief, not copied from this file
- [ ] No emoji left in the interface; one icon set at one size and stroke
- [ ] No hype words, exclamation marks, fake reviews, fake stats or invented claims
- [ ] Headline says what it does; one main button, a second action as a text link
- [ ] Long pages have a second rich moment below the fold
- [ ] Hero has a real visual or product preview with one bright moment; no fake dashboard
- [ ] Depth in three layers, one light source, objects sit on something
- [ ] Radii scale with size and nest correctly; not everything is a pill
- [ ] No bouncing or looping motion; one easing curve; reduced motion respected
- [ ] At most one background texture family, taken from the product's world, used where the moment is, with text kept readable
- [ ] Library components restyled to the project (fonts, colors, radius, spacing, easing); one showpiece per page; installed from official sources
- [ ] Direction, token plan and variety check written out before any code [N2]
- [ ] Monospace only in code, commands, paths and keyboard input [N1]
- [ ] Headlines balanced, no one-word last lines [N5]; every text role passes contrast [N6]
- [ ] Loading, saving and error states exist; feedback appears where the action happened [N8]
- [ ] Colors, type, spacing, radii and motion come from tokens [N9]
- [ ] Template test passed: the screen couldn't belong to another product

---

## Sources and credits

- **unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)),
  https://github.com/heydamir/unslop. Licensed CC BY 4.0; adapted here.
- **frontend-design** skill by Anthropic,
  https://github.com/anthropics/skills/tree/main/skills/frontend-design. Licensed Apache 2.0; adapted here.
- @murphmaxxing reels: "9 (niche) UI tricks to fix your Claude Slop website"
  (https://www.instagram.com/reels/DgTBC_AhYcE/) and "20 niche UI tricks to fix an
  AI slop website" (https://www.instagram.com/reel/Df-a8cRBQ_x/).
- @bendoescareer reel: "5 Websites Every Vibe Coder Should Know"
  (https://www.instagram.com/reels/DgKmsp3xCkv/).
- @charles.unemployed reels: "22 Backgrounds to Make Designs Less Flat"
  (https://www.instagram.com/reels/DffEWqKhKWo/) and "20 Ways to Unslop AI Designs"
  (https://www.instagram.com/reels/DfcnAJFhAa1/).
- Where these sources disagree, this file follows the Typography section. For example,
  unslop suggests mono for figures and fonts like Inter or Instrument Serif; those are
  overridden here.
