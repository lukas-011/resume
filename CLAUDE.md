# CLAUDE.md

## Project purpose

A fun personal project: a personal resume/portfolio website that showcases Lukas McCain, their resume and skills, plus "fun extras" added over time.

The current version was built by hand. **The active goal is to restructure and remodel the whole project with modern design and modern development practices.** Treat the existing code as a reference for content and personality, not as architecture to preserve.

## Current state (pre-remodel)

- **Build tool:** Vite 6 (`vite.config.js` outputs to `dist/`)
- **Pages:** three standalone HTML files
  - `index.html`: home/landing page (namespace `hero-page`). Aimed at business owners first: it funnels visitors to the Solutions page (service teaser cards, credibility band, closing call to action), with Key Skills and a link to Experience for everyone else
  - `public/ExperiencePage.html`: experience timeline (namespace `experience-page`)
  - `public/SolutionsPage.html`: business solutions for the Ohio Valley / Pittsburgh region (namespace `solutions-page`). Boilerplate with `TODO` comments marking draft copy
  - `public/ContactPage.html`: contact page (namespace `contact-page`)
- **Styling:** layout uses Tailwind utility classes in the HTML. Tailwind is loaded from the **CDN** (`cdn.tailwindcss.com`), even though `tailwindcss` is listed in devDependencies, and there is no Tailwind config, so use arbitrary values with type hints (e.g. `text-[color:var(--primary)]`). `public/css/site.css` is loaded by every page and holds the theme tokens (`--primary`, `--accent`, …) and shared components (nav, buttons, panels, the transition overlay, plus the service cards, eyebrow pill, stat tiles and call-to-action banner used on more than one page). Each page also has its own stylesheet in `public/css/` (`#page-stylesheet`) for page-only styles.
- **Page transitions:** `src/main.js` uses Barba.js + GSAP. Layered panels cover the screen, a title card shows the destination page, then the panels peel away and `[data-reveal]` blocks rise in. Reduced motion gets a cross-fade instead. While the screen is covered it swaps the `#page-stylesheet` href (and waits for it to load), hides the old container and resets the scroll position. Barba only swaps `<main>`, so the header markup must stay identical on every page, and page-specific JS must not rely on inline scripts inside `<main>`.
- **Reveals and effects:** `src/reveal.js` animates `[data-reveal]` blocks (on-screen ones right away, the rest via GSAP ScrollTrigger as they scroll into view; triggers are killed on page swap), staggers bullets, tags and stat tiles inside them, and counts up `[data-count]` numbers. `src/spotlight.js` drives the cursor glow on `.panel` cards. Note that `site.css` styles `body > header` as the sticky site header, so a `<header>` inside page content is safe.
- **Nav bubble:** `src/navBubble.js` adds a highlight pill behind the current nav link and sets `aria-current="page"`. On navigation it warps (stretches, then elastically settles) to the destination link. The transition overlay sits below the sticky header (`z-index` 40 vs 50) so the nav stays visible.
- **Animations:** Lottie through the `dotlottie-wc` web component, loaded from unpkg.
- **Assets:** `public/images/` (photos, logos, resume PDF `LukasMcCainResume.pdf`) and `public/svg/` (tech/education icons).
- **Hosting:** Cloudflare via Wrangler (`wrangler.toml`, project name `portfolio-website`).

### Known issues to fix during the remodel
- `ExperiencePage.html` and `ContactPage.html` are in `public/`. Vite copies them verbatim, so their `/src/main.js` script is not bundled in production builds.
- The `deploy:worker` script has a typo (`nmp run build`).
- `wrangler.toml` has a non-ISO `compatibility_date` (`02-07-2025`) and no static-assets config.
- `.gitignore` covers only one Rollup binary. `node_modules/`, `dist/`, `.wrangler/`, and `.idea/` should be ignored too.
- `READ.md` is UTF-16 encoded and is probably meant to be `README.md`.
- Tailwind CDN plus per-page CSS plus inline styles are mixed together. Pick one styling approach.

## Commands

```bash
npm install
npm run dev              # Vite dev server (opens browser)
npm run build            # production build -> dist/
npm run preview          # preview the production build
npm run preview:worker   # build + wrangler dev
npm run deploy:worker    # build + wrangler deploy (fix the typo first)
```

There are no tests yet.

## Remodel guidelines

- **Ask before choosing the stack.** The target framework is not decided yet (e.g. Astro, React/Next, SvelteKit, or Vite + vanilla TS). Propose options with tradeoffs instead of picking one on your own.
- **Keep the content.** Carry over all the real content: bio, experience entries, education, social links (LinkedIn, YouTube, GitHub), photos, and the resume PDF. Don't invent resume facts, job titles, dates, or skills. Ask if something is unclear.
- **Keep the personality.** The page transitions, Lottie animations, and the orange/navy palette (`#FCA311` / `#14213D`) are part of the site's identity. Modernize them; don't drop them without asking.
- **Modern practices to aim for:**
  - component-based structure with shared layout and nav (no duplicated headers across pages)
  - a single styling system (properly installed Tailwind, or CSS modules/tokens), not CDN scripts
  - npm-installed dependencies instead of CDN `<script>` tags
  - TypeScript where it makes sense
  - responsive, mobile-first layouts and a working light/dark theme toggle
  - accessibility: semantic HTML, alt text, keyboard navigation, and `prefers-reduced-motion` support for animations
  - performance: optimized and lazy-loaded images, a minimal JS bundle
  - SEO and social meta tags (title, description, Open Graph)
- **Fun extras** (mini-games, easter eggs, interactive bits) are welcome. Keep them in their own isolated components or routes so the core resume stays fast and readable.
- **Deployment** stays on Cloudflare unless the user says otherwise.
- **Work incrementally.** Restructure in reviewable steps and keep the site buildable after each one. Only commit when asked.
