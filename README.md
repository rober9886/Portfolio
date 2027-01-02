# robertdrodriguez.com

The source of Rob Rodriguez's portfolio. It is a plain static site: no Framer, no CMS and nothing to install.

- `src/content/site.json`: text for Home, Work, About and Contact, plus the menu, footer and experience list
- `src/content/<project>.json`: one file per case study
- `src/media/`: images and videos. A `photo.m.webp` next to `photo.webp` is a smaller copy for phones; every video needs a `.poster.jpg`
- `src/styles.css` and `src/main.js`: design and animations
- `build.mjs`: turns all of that into the finished pages in `docs/`

## Making a change

1. Edit the files in `src/` (never `docs/`, it is overwritten).
2. Run `node build.mjs` (Node 18 or newer).
3. Commit both `src/` and `docs/`. GitHub Pages publishes the `docs/` folder.

## Adding a project

Copy a file in `src/content/`, add its name to `CASES` or `PROJECTS` at the top of `build.mjs`, and add its card to `work.cards` in `site.json`.

## Custom domain

When the site goes live on robertdrodriguez.com, a `CNAME` file in this folder holds the domain. The build copies it into `docs/`.

Font: DM Sans (SIL Open Font License). Type styles are defined once, at the top of `src/styles.css`. Headlines are in sentence case, buttons and the moving bands in title case (except "Get in touch"), only the small labels in all caps. Smooth scrolling: Lenis (MIT).

The animated roles in the Home title live in `src/hero.js` (one scene per role, with its mouse reaction); their colors are at the top of that file.

"Latest Projects" on Home sits on the inside walls of a cube that turns while scrolling (`ride` in `build.mjs`, motion in `src/main.js`); its texts are `home.projects` in `src/content/site.json`. The Work page uses `work.projects` in the same file, with summaries.
