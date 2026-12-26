# Travinfo Field Manual (`travinfo.fun`)

Custom-coded **Astro 5 + Tailwind v4 + TypeScript + Preact** migration of `travinfo.fun` from WordPress — designed as a fast, calm, utility-first Himalayan skiing & adventure field manual.

## What's Inside
- **20 consolidated guides** (migrated from 22 WordPress posts; 2 overlapping posts merged with permanent `301` redirects)
- **4 mapped ski destinations** (`Gulmarg`, `Auli`, `Solang Valley`, `Kufri`) with inline SVG elevation profiles & seasonal snow heatmap
- **4 interactive Preact tools** (lazy-hydrated):
  - Indian Ski Trip Cost Calculator (`/tools/ski-cost-calculator/`)
  - Smart Layering & Packing Checklist (`/tools/packing-checklist/`, saved in `localStorage`)
  - Resort & Institute Compare Matrix (`/compare/`)
  - 4-Click Resort Finder Quiz (`/tools/resort-finder/`)
- **Live Conditions & Advisories Board** (`/conditions/`)
- **Zero-server fuzzy search** via Pagefind (`/search/`)
- **Dynamic SEO / GEO endpoints**: `/sitemap-index.xml`, `/rss.xml`, `/llms.txt`
- **Trust & compliance fixes**: neutral operator directory (`IISM`, `ABVIMAS`, `JKTDC`, `J&K Tourism`, disclosed referral partner), `rel="sponsored"` enforcement, truthful Privacy Policy & real auto-computed metrics.

## Scripts
```bash
npm install
npm run dev          # Local dev server
npm run build        # astro check + astro build + pagefind index
npm run preview      # Preview production dist/ output
npm run audit:links  # Check internal links, stale slugs, href="#", rel="sponsored"
```

## Deploy to Vercel
This repository includes a pre-configured [`vercel.json`](./vercel.json) with:
- Astro framework preset (`npm run build` → `dist/`)
- `trailingSlash: true`
- All `301` permanent redirects from legacy WordPress URLs
- Security & caching headers (HSTS, CSP, `X-Frame-Options`, immutable `_astro/` caching)

Import the repo in Vercel and deploy directly — no extra configuration required.

## Pre-Cutover Notes
- Connect `/conditions/` newsletter form and `/contact/` form to a real serverless backend (e.g., Resend / Brevo / Vercel Function) before live DNS cutover.
- Swap migrated placeholder photography with original timestamped field photos as available.
