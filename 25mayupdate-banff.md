# BanffBound Site Upgrade — 25 May 2026

Comprehensive playbook for rolling out the same changes across other Droid-built sites.

---

## 1. Blog Header Image Regeneration (DALL-E → Gemini)

**Problem:** 243 blog posts used generic Unsplash stock photos. 138 of them were the exact same lake image.

**Solution:**
- Created `agents/src/utils/gemini-image.js` — shared Gemini image generation utility
- Updated 3 agents (content-publisher, shareable-content, infographic-generator) to use it
- Built `scripts/regenerate-blog-images.mjs` — batch script that:
  - Extracts all blog slugs + titles from the data file
  - Matches each slug to topic-specific scene prompts (hiking, restaurants, hotels, etc.)
  - Calls Gemini API to generate unique images per post
  - Saves to `public/images/blog/{slug}.webp`
  - Updates the data file to reference local paths instead of Unsplash URLs
- Model used: `gemini-3.1-flash-image-preview`
- API: `GEMINI_API_KEY` stored in `agents/.env` (gitignored), referenced in `.env.example`

**To replicate:**
1. Create the shared `gemini-image.js` utility
2. Create a site-specific batch script with scene hints relevant to the site's content
3. Run: `GEMINI_API_KEY=xxx node scripts/regenerate-blog-images.mjs`
4. Update any agents that generate images to use the shared utility
5. Remove Unsplash preconnect from BaseLayout

---

## 2. Fix Missing Blog Content (Orphaned Content Files)

**Problem:** 59 blog posts showed "Content coming soon." The content existed in `blogContent3.ts` but `[slug].astro` only imported from `blogContent.ts`.

**Root cause:** The content-publisher agent writes to `blogContent3.ts`, but the page template never imported it.

**Fix:** Added the import to `[slug].astro`:
```js
import { blogContent as blogContentMain } from '../../data/blogContent';
import { blogContent3 } from '../../data/blogContent3';
const blogContent = { ...blogContentMain, ...blogContent3 };
```

**To replicate:** Check which content file(s) the auto-publisher agent writes to. Verify the page template imports ALL of them.

---

## 3. Legal Compliance Pages

**Created:**
- `/privacy` — Privacy policy covering GA4, Google Ads, AdSense, affiliate cookies (Expedia, GetYourGuide, VRBO), GDPR/PIPEDA/CCPA rights
- `/terms` — Terms of service with FTC-compliant affiliate disclosure, content disclaimers, outdoor activity liability
- Cookie consent banner in BaseLayout with per-category toggles (Essential, Analytics, Advertising, Affiliate), stored in localStorage
- Affiliate disclosure line in footer

**To replicate:**
1. Create `privacy.astro` and `terms.astro` using BaseLayout + Breadcrumbs
2. Customize for the site's specific analytics IDs, affiliate programs, and business entity name
3. Add cookie consent banner to BaseLayout (after Footer, before closing body tag)
4. Add footer links + disclosure line

---

## 4. Email Capture (Mailchimp)

**Added newsletter signup in 3 locations:**
- Homepage — full-width section ("Get the [Site] Insider Guide")
- Footer — compact input + button in the about column
- Blog posts — card between article content and tour widget

**Implementation:**
- Standard Mailchimp embedded form pattern
- `action="https://[list].us16.list-manage.com/subscribe/post?u=xxx&id=xxx"`
- Honeypot field for bot protection: `<div aria-hidden="true" style="position: absolute; left: -5000px;"><input type="text" name="b_xxx_xxx" tabindex="-1" value="" /></div>`
- `method="post" target="_blank" novalidate`

**To replicate:**
1. Create Mailchimp audience for the site
2. Get the form action URL from Audience → Signup Forms → Embedded Forms
3. Add forms to homepage, footer, and blog layout
4. Include the honeypot field from the embed code

---

## 5. Site Search (Pagefind)

**Implementation:**
- Install: `npm install -D pagefind` (or `@pagefind/default-ui`)
- Build script: `astro build && npx pagefind --site dist`
- Added search modal to Header with Cmd+K / Ctrl+K keyboard shortcut
- Pagefind UI lazy-loaded on first open
- Styled to match site colors

**To replicate:**
1. Add pagefind to devDependencies
2. Append `&& npx pagefind --site dist` to the build script
3. Add search button + modal to Header component
4. Add Pagefind UI CSS overrides to match site theme
5. Add keyboard shortcut listener

---

## 6. Schema Markup

**Added JSON-LD schema to 14+ pages:**

| Page Type | Schema Type |
|-----------|-------------|
| Hiking/Trails | `ItemList` with `TouristAttraction` |
| Restaurants | `ItemList` with `Restaurant` |
| Skiing | `ItemList` with `SkiResort` |
| Lakes/Scenic | `ItemList` with `TouristAttraction` |
| Weather/Wildlife/FAQ pages | `FAQPage` |
| Packing list | `HowTo` |
| Contact | `ContactPage` with `Organization` |
| Tools | `CollectionPage` with `ItemList` |
| Trip planner | `TouristTrip` |
| Activity detail | `TouristAttraction` |

**To replicate:** Read each page, identify the content type, add appropriate `<script type="application/ld+json">` with real data from the page. Use geo coordinates where relevant.

---

## 7. Performance & Accessibility Fixes

| Fix | Detail |
|-----|--------|
| Defer analytics | Move GA4/AdSense/Ads scripts from `<head>` to before `</body>` |
| Color contrast | Change `--color-text-light` from `#6b6b6b` to `#595959` (WCAG AA on light bg) |
| Reduced motion | Add `@media (prefers-reduced-motion: reduce)` block to global CSS |
| Web App Manifest | Create `public/manifest.json` with site name, theme color, icons |
| Service Worker | Create `public/sw.js` that precaches key pages for offline access |
| Register SW | Add `navigator.serviceWorker.register('/sw.js')` in BaseLayout |
| Back-to-top button | Floating button, shows after 500px scroll, smooth scroll |
| Custom 404 | Mountain-themed "Trail Not Found" page with search + popular links |

---

## 8. Author Bio Box on Blog Posts

Added to BlogLayout between the article-updated and "Back to All Guides" link:
- Circular styled initials avatar (site primary color bg, accent border)
- "Written by [Name]" with credentials
- Links to /about and LinkedIn
- Styled as a card

---

## 9. Comparison Pages (High-Value SEO)

Created 3 pages targeting high-search-volume comparison queries:
- `/moraine-lake-vs-lake-louise` — Side-by-side table, FAQ schema, affiliate CTAs
- `/banff-vs-jasper` — Park comparison with "can you do both?" section
- `/sunshine-vs-lake-louise-vs-norquay` — Three-way ski resort comparison

**Pattern for other sites:** Identify the top "X vs Y" queries in Google Search Console or keyword tools. Create dedicated pages with comparison tables, opinionated verdicts, FAQ schema, and affiliate CTAs.

---

## 10. Data Layer Improvements

| Task | Detail |
|------|--------|
| Restaurants extracted to data file | Created `src/data/restaurants.ts` with typed interface, 32 entries across 4 areas, with coordinates |
| Trail crowd/parking data | Filled `crowdLevel` and `parkingCapacity` for all 80 trails |
| Hotel coordinates | Added individual `lat`/`lng` to all 95 hotels (were falling back to area centers) |

**To replicate:** Audit all data files for missing fields. Extract any hardcoded page data into proper TypeScript data files with typed interfaces.

---

## 11. Trip Builder Persistence

Added to the interactive trip planner:
- **localStorage persistence** — selected template survives page navigation
- **URL sharing** — `?template=xxx` parameter, "Share This Itinerary" button copies link
- **Print support** — `@media print` CSS hides nav/footer/CTAs, clean itinerary layout

---

## 12. UGC Trip Report Form

Created `/trip-reports` with Formspree form:
- Fields: name, email, dates, days, season, activities (checkboxes), highlights, tips, rating (1-5 stars)
- Added links to it in footer and blog post footer
- Formspree free tier: 50 submissions/month

---

## 13. Live Conditions System

**Architecture:** Build-time data fetchers → JSON files → consumed by Astro pages. GitHub Action triggers rebuild every 2 hours.

**5 data fetchers** (`scripts/fetchers/`):

| Fetcher | Source | Data |
|---------|--------|------|
| `environment-canada.mjs` | Open-Meteo API (free, no key) | Current weather + 5-day forecast for Banff + Lake Louise |
| `parks-canada.mjs` | parks.canada.ca/pn-np/ab/banff/bulletins | Trail closures, fire alerts, area closures |
| `road-conditions.mjs` | 511.alberta.ca API | Highway conditions for 6 Banff-area roads |
| `snow-report.mjs` | Resort websites (HTML scrape) | Ski resort status, base depth, open/closed |
| `seasonal.mjs` | Pure logic (date-based) | Current season, highlights, active activities |

**Output:** JSON files in `src/data/live/` consumed by Astro at build time.

**Pages:**
- `/conditions` — Live dashboard showing all data
- Homepage — seasonal conditions strip below hero
- Header — seasonal indicator dot next to "Conditions" link

**GitHub Actions:**
- `refresh-data.yml` — Runs every 2 hours, fetches data, commits if changed, triggers deploy
- `build-check.yml` — Validates build on push (skips `[skip ci]` commits)

**CRITICAL LESSON:** The build script MUST run `node scripts/fetch-live-data.mjs` BEFORE `astro build`. Without the JSON files on disk, Vite's static import resolution fails even inside try/catch. Always commit seed JSON files to git as fallback.

**Build script pattern:**
```json
"build": "node scripts/fetch-live-data.mjs && astro build && npx pagefind --site dist"
```

**To replicate for another site:**
1. Create fetchers for that site's relevant data sources
2. Create `fetch-live-data.mjs` orchestrator
3. Add `fetch-data` script to package.json
4. Prepend `node scripts/fetch-live-data.mjs &&` to the build script
5. Commit seed JSON files
6. Create the GitHub Action for scheduled refresh
7. Create a `/conditions` dashboard page

---

## 14. Email Validation (Agent System)

**Problem:** Outreach agents scraped contact pages and emailed random addresses found in HTML (footers, widgets, comments).

**Fix:** Created `agents/src/utils/email-validator.js` with:
- Domain matching (email must match target website domain)
- MX record DNS check
- Blocklist (noreply, notifications, system addresses, schema.org, etc.)
- Code artifact rejection (hex hashes, file extensions)

Updated all 3 outreach agents to use the shared validator.

---

## 15. Agent Bug Fixes

| Agent | Fix |
|-------|-----|
| keyword-miner | Fixed date overlap bug, adjusted for Search Console 3-day lag, added intent classification |
| ga4-briefing | Fixed timezone (was Europe/London, should be America/Edmonton), added error handling |
| content-publisher | Replaced generic GYG city link with activity-specific deep links |
| content-refresher | Fixed regex that dropped trailing commas when adding `lastUpdated` |
| internal-linker | Added money page prioritization for link equity |

---

## Deployment Checklist

When rolling out to a new site:

1. [ ] Create shared Gemini image utility + regenerate blog images
2. [ ] Verify all content files are imported in page templates
3. [ ] Create privacy policy + terms + cookie consent
4. [ ] Set up Mailchimp audience + add signup forms
5. [ ] Install Pagefind + add search to header
6. [ ] Add schema markup to all content pages
7. [ ] Defer analytics scripts to body end
8. [ ] Fix color contrast + add reduced-motion + manifest + SW
9. [ ] Add author bio to blog layout
10. [ ] Create comparison pages for top search queries
11. [ ] Extract hardcoded data to typed data files
12. [ ] Add Trip Builder persistence if applicable
13. [ ] Set up Formspree for UGC
14. [ ] Build live data fetchers for site-specific sources
15. [ ] Create conditions dashboard page
16. [ ] Set up GitHub Action for scheduled rebuilds
17. [ ] Update BUILD_LOG.md with known issues
18. [ ] Verify email validation in outreach agents
19. [ ] Fix agent bugs + align with strategy
