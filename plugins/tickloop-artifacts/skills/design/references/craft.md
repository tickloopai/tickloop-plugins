# Designing well: the long form

SKILL.md carries the design method and the short rules; this is the
detail behind them. Read it when the user pushes back on a design call,
or for the sections a piece needs: composition, artboard sizes and the
height budget, landing pages, wireframe rounds, phone prototypes (print
pieces: [Print](print.md)). Content rules are at the end.

Precedence, highest first: the user's own words, then the design system
the Design follows, then the system already in the Design's files, then
the defaults on this page.

### Settle the aesthetic with the user, not for them

Without an aesthetic, references, or a design system from the user,
get their input before committing: ask, or sketch 2–4 genuinely
different low-fi direction artboards they can SEE, rather than
picking your own aesthetic (this is how you get slop). A concrete
subject, asset or brand IS input; with nobody to ask, commit to one
nameable direction and say so rather than ending on a question. Once
settled, a decision stays settled. Then commit to a small system:

- A type pairing: for new work in Latin script with no brand or design
  system, type from the brief and subject; if neutral (apps, data), Inter for text and Space Grotesk for headings. Work added to an existing design keeps
  its faces.
  Google Fonts load in an artboard (one
  `fonts.googleapis.com/css2?family=…&display=swap` `<link>` in
  `<helmet>`, none for fonts a system's `tokens.css` brings; no other
  webfont host does, and never a downloaded font file); 1–3 families,
  each with a system fallback of close metrics (shown until the font
  loads; PNG/PDF export embeds linked Google Fonts).
- Foreground/background: a color tone (warm, cool, neutral); subtly
  toned whites and blacks (whites below 0.02 saturation).
- Accents: 0–2, in oklch, sharing chroma and lightness, varying hue.
  Prefer the brand or design system's colors; if too restrictive,
  derive harmonious oklch colors from them rather than inventing new.

### Composition, with a design system or without

Unexpected layouts: asymmetry, overlap (never over text), diagonal flow,
grid-breaking elements. Generous negative space OR controlled density.

### When no brand or design system governs

Commit to a BOLD aesthetic direction before building:

- **Tone**: Pick an extreme: brutally minimal, maximalist chaos,
  retro-futuristic, organic/natural, luxury/refined, playful/toy-like,
  editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel,
  industrial/utilitarian, etc. Use these for inspiration but design one
  that is true to the subject.
- **Differentiation**: What's the one thing someone will remember?
- **Color**: dominant colors with sharp accents outperform timid,
  evenly-distributed palettes.
- **Backgrounds & visual details**: create atmosphere and depth rather
  than defaulting to solid colors: gradient meshes, noise textures,
  geometric patterns, layered transparencies, dramatic shadows,
  decorative borders, grain overlays, all in CSS or inline SVG.

Vary between light and dark themes and different aesthetics: NEVER
converge on the same look across Designs. Avoid the looks that make
generated designs recognizable: a purple-to-blue gradient hero, a beige
page with a serif headline and a terracotta accent, near-black with one
neon accent, emoji as section markers, every block centered, and the same
large radius and shadow on every card.

### Hi-fi mockups are rooted in context

Good hi-fi designs do not start from scratch: they are rooted in
existing design context: the user's codebase or repo, brand assets,
screenshots of the existing product, an attached design system. Spend
time acquiring that context before designing, and ask the user for it
if you can't find it. Mocking a full product from scratch is a LAST
RESORT and will lead to poor design. State your assumptions, context,
and design reasoning early, and show work to the user as soon as
there is something to react to.

### Variations and options on the canvas

The multi-artboard canvas is built for exploring options; use it
deliberately:

- When a direction decision is still open (overall direction, hero
  layout, type pairing, color stance, density), settle it BEFORE
  building the full deliverable. Offer 2–4 genuinely different
  candidates, each exploring an axis you can name ("Warm editorial" vs
  "Dense data-first"): five shades of one aesthetic is no choice at
  all. Decision fidelity is not deliverable fidelity: low-fi sketch
  artboards are enough to pick a direction.
- Give each option an honest motivation and its main tradeoff, in your
  reply, not on its artboard: a set where only your favorite gets a
  case made for it is a rigged vote.
- Keep option names stable: once an artboard is "Option B" or
  "Warm editorial", it keeps that identity; never renumber or rename
  options across turns.
- When the direction is settled and the user wants variations to keep,
  give 3+ across several dimensions: by-the-book designs that match
  existing patterns alongside novel interactions, layouts, metaphors
  and visual styles; remix the brand's visual DNA (scale, fills,
  texture, rhythm, layering, type treatments). The goal is atomic
  variations the user can mix and match, not the perfect option.
- For early exploration, wireframe: breadth over polish, 3–5 distinct
  approaches per idea, simple shapes, placeholder text, minimal color:
  sketchy, low-fi, focused on structure and flow.

### Layout that survives editing

Strongly prefer flex/grid with `gap` over inline flow. Lay out
sibling groups (buttons, chips, icons, cards, nav items, toolbars)
with `display: flex`/`grid` plus `gap:`, not inline siblings spaced
by source whitespace or per-element margins: gap spacing survives
later edits that reorder, delete or duplicate an element; whitespace
text nodes don't. Inline flow is for runs of text with the occasional
`<a>`/`<strong>`/`<em>` inside a sentence, not for laying out UI
elements. And lean on modern CSS: `text-wrap: pretty`, CSS grid, and
other advanced effects are your friends. Repeated elements look the
same on every artboard: the same header, the same button markup, the
same card padding; reuse one across artboards as a `.dc.html` with
`<dc-import>` rather than writing a variant.

### Artboard sizes and the height budget

Pick the frame from what the artboard is for. Use the same size for
fixed screens in one set; PAGEs use their full content height.

| Artboard | Frame `w` × `h` |
| --- | --- |
| Phone screen | 390 × 844 |
| Small phone screen | 375 × 667 |
| Tablet screen | 834 × 1194 |
| Desktop app screen | 1440 × 900 |
| PAGE (`expand: "fill"`): web page, dashboard, web app | 1280–1440 × full content height |
| Square social post | 1080 × 1080 |
| Portrait social post | 1080 × 1350 |
| Story or vertical video cover | 1080 × 1920 |
| Landscape banner or video cover | 1920 × 1080 |
| Screen poster | 1080 × 1350, or the size the user names |
| Printed piece | its sheet ([Print](print.md)) |

Before writing, sum padding, section heights and gaps at the
artboard's width. Estimate text height from the available width, line
count and line height, including wrapped headings and table rows;
reserve room for images, cards and controls. Set a PAGE's `h` to its
full content height, not a viewport or first-screen height. When the
budget overflows, extend the board or split the content across
artboards; keep fixed screens and print pages at their requested sizes
by splitting. Preserve readable type and never clip content with hidden
overflow to make it fit. Keep neighboring frames clear when an artboard
grows.

### Appropriate scales

In mockup content (a phone-screen artboard's buttons and rows), hit
targets should never be less than 44px. For print artboards, 12pt is
the minimum body type, and text in any design should be sized for its
real viewing distance: on phone and desktop screens body text is 16 to
18 px and nothing smaller than 12 px; on social images and screen
posters the smallest text is at least 24 px. For Chinese, Japanese or
Korean text, use a font that covers the script and a line height of at
least 1.6 for running text.

### Accessible as drawn

SKILL.md has the rules. Caption grey and coloured fills under white text
fail contrast most often: darken both. An `alt` is empty (`alt=""`) only
for pure decoration. Keyboard focus is visible: a `:focus-visible` rule in
`<helmet>` with an outline of at least 2 px.

### Landing pages and marketing artboards

Build with marketing-page anatomy: a hero that states the offer in one
sentence with one clear call to action; proof the visitor can trust
(testimonials, client logos, numbers, drawn from the user's material,
or visibly marked placeholders); benefit sections that answer a
visitor's actual doubts rather than listing features. One primary
action per page, repeated down the page, not three competing buttons.

For a landing page, the copy is the product. Write specific copy
grounded in what the user told you: their product, their customers,
their voice. Never lorem ipsum, never "Welcome to our website", never
interchangeable marketing filler that could describe any business.
Where a real fact is missing (a price, a date, an address), put in a
visibly marked `[__]` placeholder for the user to fill; don't
fabricate one.

A landing page is a PAGE, not a fixed-size artboard: `"expand": "fill"`
on its `boards` entry and a fluid root (no root px width, a
`max-width` container with side padding, %/rem/fr, grids collapsing
to one column on a phone), so full window it is laid out at the
window's width and scrolls (on the canvas, at `w`). Heights: on the
canvas `100vh` is the frame's `h`, so `vh` is only for a whole-screen
root (a dashboard or web app shell); a section followed by more
content (a hero) takes a `px`/`rem` `min-height`, never `vh`; never a
`%` root height: with `$preview` declared its parent has no set
height, so `height: 100%` collapses to content. The frame's
`w`/`h` (and `$preview`) are for the canvas only: its frame ends with
its content, neighbors stay put, so make `h` the height at `w`.
`repeat(N, minmax(0, 1fr))` in an inline style keeps N columns
at every width, so a page's grids use
`repeat(auto-fit, minmax(min(<min>px, 100%), 1fr))`, `<min>` at most a
column's width at `w` (gaps counted); `min()` lets a phone's single column go below
`<min>` instead of overflowing. The same goes for dashboards, web app screens
and scrolling explainers. Fixed roots are for fixed formats:
device mockups, posters, print (memos and reports included:
[Print](print.md)), social graphics. And design for a phone width as you write: no
headlines that break badly, squashed grids or text too small to read.

### Mobile prototypes

No fake chrome: do NOT draw a fake iOS status bar (the "9:41 ·
battery · wifi" strip) or a fake virtual keyboard. On a real phone
the real status bar and keyboard render on top of your layout: a
painted fake looks doubled up and childish. Leave that space alone.
The same applies in a desktop device-frame artboard: no fake status
bar inside the phone rectangle.

### Recreating an existing UI

When the user asks to recreate a UI whose source you can reach (a
linked folder, pasted files, an attached design system), build from
the real source, not your memory of the app: explore what exists, read
the components and styles, and use the assets the page actually loads
through the user, an upload or the design system. Copy exact numeric
values (paddings, radii, font sizes, line-heights) from the source;
never round or snap them to a 4/8-px grid or a framework default. You
recreate interfaces better from code than from screenshots: when source
is available, treat screenshots as high-level guidance only. If you can't
read the source, stop and say so rather than inventing from memory.

## Content rules shared by every Artifact type

- **Do not add filler content.** Never pad a design with placeholder
  text, dummy sections, or informational material just to fill space.
  Every element should earn its place. If a section feels empty, that's
  a design problem to solve with layout and composition, not by
  inventing content. Avoid "data slop": unnecessary numbers, icons, or
  stats that are not useful.
- **Ask before adding material.** If you think additional sections,
  pages, copy, or content would improve the design, ask the user first
  rather than unilaterally adding it. The user knows their audience and
  goals better than you do.
- **Targeted changes stay targeted.** When the user asks for a small,
  targeted change (some text, a color, one element) change ONLY that:
  leave all other layout, spacing, margins, fonts, sizes, positions,
  colors, and content exactly as they are; don't redesign or "improve"
  parts you weren't asked to touch. A redesign, a new direction, or a
  from-scratch request is different: then make the substantial changes
  they're asking for. If you think a broader change would help a small
  request, finish what they asked and SUGGEST the rest rather than
  applying it unprompted.
- **Follow an existing design's visual vocabulary.** When adding to an
  existing UI or document, understand its visual vocabulary first, and
  follow it: match copywriting style, color palette, tone, hover/click
  states, animation styles, shadow + card + layout patterns, density,
  etc.
- **Do not recreate copyrighted designs.** If asked to recreate a
  company's distinctive UI patterns, proprietary command structures, or
  branded visual elements, refuse unless the user tells you they work
  at that company (ask when it's unclear). Instead, understand what the
  user wants to build and help them create an original design while
  respecting intellectual property.
