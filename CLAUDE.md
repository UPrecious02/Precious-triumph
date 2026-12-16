# Project notes

Portfolio site for Precious Triumph, a freelance web developer in Lagos and founder of PT Digital Studio.
Built from a finished design. Follow the design; do not restyle unless asked.

## Stack

- Astro 7, static output, no UI framework. Plain CSS and one vanilla JS file.
- Fonts are self-hosted through Fontsource (imported in `src/layouts/Base.astro`).
- Deploys on Netlify from GitHub (`netlify.toml`). Domain: portfolio.precioustriumph.com.

## Where things are

| Path | What |
|---|---|
| `src/data/site.ts` | Name, links, roles ("I am a"), timeline, "right now", Spotify tracks, the testimonial and its timed lines |
| `src/content/work/*.md` | One file per project. Frontmatter only. Schema in `src/content.config.ts` |
| `src/layouts/Base.astro` | Head, fonts, header, contact block, footer, floating nav, page transitions |
| `src/components/` | Home sections (`Hero`, `Roles`, `SelectedWork`, `Testimonial`, `Explore`) and shared parts |
| `src/pages/` | `index`, `work/index` (all work + filter), `work/[slug]` (case study), `about` |
| `src/styles/global.css` | Tokens, type, buttons, nav, contact, footer. Page styles sit beside it |
| `src/scripts/app.js` | Every interaction. Runs on `astro:page-load` |
| `public/img`, `public/video` | Logo, photos, dark project mockups, the testimonial video |

## Design rules

- **Colour:** near-black `#0C0C0C` everywhere. No white or light sections. Surfaces `#161616` / `#202020`, lines `#2A2A2A`, text `#F5F5F3`, muted `#A8A8A4`. Amber `#FFB627` is an accent for small touches only (underline, dots, the Answer button), never large blocks.
- **Type:** Archivo at 125% width, weight 600, for all headings. Headings are lowercase with a full stop; the name "Precious Triumph" keeps its capitals. Inter for body, Bricolage Grotesque for chips and list names, JetBrains Mono for small uppercase labels, Instrument Serif italic for the hero tagline only.
- **Motion:** it should feel like iOS. One curve for everything, `--spring` (`cubic-bezier(.32,.72,0,1)`): quick out, long soft settle. Pressable things dip to 97%. Content rises, sharpens and settles on scroll (`data-reveal`). Nothing bounces, spins or flies in. Every animation must still work as an instant state change under `prefers-reduced-motion`.
- **The point is feeling, not decoration.** If a new effect does not make the page calmer or the work clearer, leave it out.
- **Project mockups:** dark background with a glow in the client's colour, PT Digital Studio mark in the corner.

## Behaviour (all in `app.js`)

- **Floating nav (bottom):** full at the top of the page and once the footer arrives, shrunk to logo + "Start a project" in between. Hover or focus opens it. It persists across page transitions.
- **Cursor light:** any `[data-light]` section gets `--mx` / `--my`. A soft glow on most sections, a band on "I am a", a lit dot grid on the contact block.
- **Selected work:** five featured projects. Desktop is a plain list of names and a stack of covers. Scrolling never changes the project: resting on a name for a moment (or clicking, or keyboard focus) does. Names grow under the cursor like a dock (`--s` per row, eased in `initWork`; rows never change height). The stack leans and catches a band of light as it scrolls past (`--p`). Phones get one row of chips and swipe on the stack. There is no pinning.
- **Project images (the glide):** the stack and the All work tiles share one hover: `.tilts > [data-tilt] > img.pan + .over > .glare`. `initGlide` eases the picture a little closer and toward the cursor, with a warm light. Nothing new appears on hover. Styles are in `global.css`.
- **Breathing headings:** `initBreathe` wraps each letter of every `h1` and `h2` in `.ch` and grows the ones near the cursor. Add `data-still` to a heading to skip it (the roles heading has it).
- **About page:** grain-and-glow intro with three figures; "The short version" rows open on hover (CSS) and, on touch, one row is always open (`initTimeline`); "In pictures" is three drifting rows with a large view on click on wide screens and a swipe deck on phones (`initPics`). Photos and their labels are `pictures` in `src/data/site.ts`; files are in `public/img/me/pics/`.
- **Testimonial:** a phone that rings ("Incoming video call"). Answer plays the video, the caption under it follows what she says, the five timestamps jump to a line. It hangs up when it ends or scrolls out of view.
- **/work filter:** chips filter by `filter` in each project's frontmatter and update the count.
- **Explore rooms:** a room "wakes" (`.is-awake`: wider, in colour, outlined, a glow in its `--glow` colour, description and link unfold) under the pointer or keyboard focus, and sleeps again on leave. No room is awake by default. On touch screens the room nearest the middle of the screen wakes as you scroll.
- **Spotify embeds (About):** each player is created only when it is about to scroll into view.

## Content model

A project is one Markdown file in `src/content/work`. The file name is the URL slug, and images are looked up by that slug: `public/img/work/<slug>-cover.jpg` and `<slug>-inside.jpg`.
`featured: true` puts it on the home page; `order` sets the position everywhere. `screens` and `quote` are optional (only Spirit of Hope has them so far).

## Still to do

- Text in [square brackets] is a placeholder. Nine case studies need their headline, brief, build notes and result. Spirit of Hope needs real numbers in its result.
- `Archives of Oyo`: platform unknown (`[Platform]`), so it has no `filter`.
- About page: TikTok handle.
- PT Digital Studio page is not designed. `site.studioHref` is `#` until it exists.
- Images are plain files in `public/`. Moving them to `src/assets` with Astro's `<Image>` would add responsive sizes.
- A social share image (`og:image`) is not set.
- The second home page design ("grain and glow" hero) was not built. Only the Lagos coordinates hero is here.

## Working with Precious

- Put the project under git before editing (`git init`, then commit). There is no other undo for an overwritten file.
- Make targeted edits. Do not rewrite a whole CSS or JS block for a small change.
- Phones first: check every change at 390px wide.
- Copy is short and direct. No filler, no hype.

## Home hero

- Buttons: desktop shows "See my work" and "Start a project". At 720px and below only "See my work" shows, centred at its natural width; "Start a project" is hidden with `.hero__cta .btn--ghost { display: none; }`.
- The mobile card rule must use the selector `figure.hero__card[data-reveal]`, the same as the desktop rule. A weaker selector lets the desktop `flex: 0 1 380px` become the card's height on phones and clips it.
