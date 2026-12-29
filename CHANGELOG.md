# Changelog

All notable changes to Respool are documented here.

## [1.3.0] — 2026-12-29

### Added
- Print labels on Avery sheets, from the Labels page. It makes a PDF for 1" x 2-5/8" (5160, 8160 or the removable 6460), 2" x 2-5/8" (6572) or 2" x 4" (5163) labels. It can start partway down a used sheet, and a test page helps line up the printer

### Removed
- The "Print Labels" button, which printed the whole page, with labels at 1.5 times their stated size

---

## [1.2.8] — 2026-12-29

### Fixed
- Scanning a label's QR code opens the spool. The page it points to, `/s/{shortId}`, never existed. Labels already printed with the right address work too
- Scanning a label while signed out opens the spool after you sign in
- QR codes on labels are drawn sharper. On the Minimal label the squares were uneven, and some readers couldn't read it

---

## [1.2.7] — 2026-12-29

### Security
- Audit log entries can only be written by the server's own code, and they record the visitor's address from `X-Real-IP`
- Docker images no longer contain the `.env` file. Images built before this version do, so don't share or push them

### Changed
- "Deploy to Production" only runs when started by hand. Merging to `main` no longer queues it
- docker-compose passes `NEXT_PUBLIC_APP_URL` to the build, or `BETTER_AUTH_URL` when it is empty. An empty value left the site's address out of the labels

---

## [1.2.6] — 2026-12-29

### Added
- Checks on every pull request and on `main`: type check, tests and build
- A test that compares `better-auth`'s tables with the Prisma schema. It fails on the kind of update that broke two-factor login on 1.2.3
- Renovate opens dependency updates. A person merges them, and PostgreSQL majors stay a manual job

---

## [1.2.5] — 2026-12-27

### Security
- `better-auth` 1.7.32 (1 critical, 3 high and 3 low advisories)

### Added
- Two-factor limits, from `better-auth`: 5 wrong codes end the sign-in attempt, and 10 in a row lock two-factor sign-in for 15 minutes. The code page now sends you back to sign in when an attempt ends

### Changed
- Sign-in limits count attempts per `X-Real-IP`, which nginx sets. Behind Cloudflare, the default header made all visitors share one limit on 1.2.3

### Fixed
- Two-factor login on 1.2.3, where turning it on or signing in with it failed because the `TwoFactor` table lacked three columns that `better-auth` 1.6.22 needs. The new migration adds them

---

## [1.2.4] — 2026-12-27

### Security
- `next` 16.3.6 to 16.5.3 (2 critical and 2 high advisories, exact version raised)
- Lock file updates inside the existing ranges: `cross-spawn` 7.1.1 (critical), `vite` 8.1.7 (critical, tests only), `zod` 4.6.7, `es-toolkit` 1.53.1, `shadcn` 4.24.1, `vitest` 4.1.12, `typescript-eslint` 8.77.0, `ip-address` 10.7.4, `minimatch` 11.0.23, `postcss-selector-parser` 7.1.8, `semver` 6.3.2 / 7.8.6
- `shadcn` 4.24.1 no longer installs `express`, `hono` or `body-parser`, and uses `@modelcontextprotocol/server` in place of `@modelcontextprotocol/sdk`

### Changed
- Dockerfile: production dependencies install on Alpine, so the image gets the `sharp` build that matches the runner

---

## [1.2.3] — 2026-10-07

### Security
- Patched dependency advisories via in-range lockfile bumps: `proxy-addr` 2.0.8 (critical), `@modelcontextprotocol/sdk` 1.31.0, `brace-expansion` 1.1.21 / 5.0.12, `fast-uri` 3.1.8, `sharp` 0.35.5, `source-map-js` 1.2.2, `hono` 4.13.7, `postcss-selector-parser` 7.1.6

---

## [1.2.2] — 2026-04-12

### Added
- **Delete account** — danger zone on profile page with typed confirmation ("delete my account"), cascading deletion, last-admin protection
- **Landing page demo** — interactive preview section showing spool cards, dashboard stats, and calculator example so visitors can see the app before signing up

### Changed
- Landing page — removed "Self-Hosted" feature card, updated tagline to "3D printing filament management", added 2 new feature cards (QR Labels, Smart Reorder), final CTA section
- Footer — fixed "A" color mismatch (now consistent muted text)
- Button component — added `cursor-pointer` globally, `cursor-not-allowed` on disabled

### Fixed
- MFA Enable button missing pointer cursor on hover

---

## [1.2.1] — 2026-04-12

### Changed
- Footer redesigned — removed projects column, made "Nindroid Systems" a clickable link, updated tagline
- Added changelog link to footer resources

### Added
- CHANGELOG.md

---

## [1.2.0] — 2026-04-12

### Added
- **Multi-slicer G-code support** — auto-detects 8 slicers (EufyMake, Cura, PrusaSlicer, OrcaSlicer, BambuStudio, Simplify3D, IdeaMaker, KISSlicer)
- **Calculator refactor** — extracted `useCalculator` hook, split into focused sub-components (965 LOC → 319 LOC main file)
- **MFA / 2FA** — full enable/disable/verify flow with TOTP via Better Auth twoFactor plugin
- **Test suite** — 162 tests across 11 files (vitest) covering validators, parser, filament utils, constants, color distance, slicer profiles

### Fixed
- Error handling consistency — all catch blocks now inspect errors properly
- Type safety improvements — Prisma typed inputs, union types for roles/statuses
- 50 desloppify review findings resolved across 6 quality dimensions
- Removed unused dependencies and dead files

---

## [1.1.0] — 2026-04-12

### Added
- **Admin Dashboard Suite** — 9 modules:
  - Dashboard overview with stat cards, user growth chart, alerts panel
  - Enhanced user management with search, filters, detail views, bulk actions
  - Analytics with DAU charts, material/brand popularity, filament economy
  - Audit log viewer with category/severity filters and detail expansion
  - Security dashboard with auth events, suspicious activity detection, session management
  - System health with DB stats, table sizes, environment check, maintenance actions
  - Content management for filament colors and materials
- **Audit logging** — comprehensive `audit()` utility wired into all server actions across the entire app
- Admin layout with sub-navigation tabs

---

## [1.0.0] — 2026-04-12

### Added
- **Global footer** — "A Nindroid Systems Project" branding, version badge, resource links
- **Filament presets** — save/reuse brand+material+temp combos, community library from SpoolmanDB, auto-detect prompt for duplicates
- **QR code labels** — 4 templates (compact/standard/detailed/minimal), per-field toggle with live preview, batch download as ZIP, print-ready layouts
- **Purchase links & reorder center** — purchase URL/price/vendor per spool, reorder dashboard with low-stock alerts, usage rate predictions, shopping list, cost analytics

---

## [0.x] — 2026-03-23 to 2026-04-12

### Core Features
- Spool CRUD with rich metadata (brand, material, color, mass, diameter, temp)
- Usage logging with quick-log from spool cards
- Boxes for organizing spools with drag-and-drop assignment
- Print tracking with dual-mode flow (pre-print planning, post-print logging)
- Dashboard with stat cards, material charts, usage charts, activity feed, low filament alerts
- Spool swap calculator with per-layer G-code parsing
- Settings page with material options, date/time format, units, low filament threshold
- Admin panel with user management (role toggle, ban/unban, delete)
- Profile page with account stats, edit name, connected accounts, 2FA status

### Design System
- Jade green gradient color system (5 green tones across UI elements)
- Custom material type colors (8 materials, each with unique color)
- Filament color database with 70+ curated colors across 7 categories
- Framer Motion animations, glass-morphism cards, gradient borders
- Responsive layout: desktop sidebar, tablet collapsible, mobile bottom nav

### Infrastructure
- Better Auth with email/password, GitHub OAuth, Google OAuth, TOTP 2FA
- PostgreSQL 17 via Docker with Prisma ORM
- Docker multi-stage build (bun for deps/build, node:22-alpine for runtime)
- GitHub Actions deploy pipeline with concurrency control and auto-rollback
- Self-hosted on Prizmo behind nginx + Cloudflare DNS

### Quality
- TypeScript strict mode, Zod validation on all forms + server actions
- Sequential spool numbering (Bambu-style, never reuses)
- Auto-box creation by color similarity (CIE76 Delta-E in LAB space)
- Dual-color filament support with diagonal split swatches
- Custom StyledSelect component replacing all native dropdowns
- Shared `requireUser()` / `requireAdmin()` auth helpers with banned-user checks
- Desloppify score: 80.0/100 strict (20-dimension subjective review completed)
