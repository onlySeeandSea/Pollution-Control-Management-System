# Testing and Quality Assurance

## How this prototype was verified

The development environment could not reach the npm registry, so `npm install` / `next build` could not be run there. Verification used the tools that were available:

| Check | Method | Result |
|---|---|---|
| Type check of all application code | `tsc --strict` over `src/` with typed stand-ins for React/Next/lucide (`harness/types`) | **0 errors** |
| Styles | Real Tailwind CSS v4 compiler over `src/app/globals.css` | Compiles; all screens styled |
| Every route renders | esbuild bundle of the real pages + headless Chrome (`harness/routes.py`), 18 routes incl. 404 | **0 console errors** |
| Functional workflows | Playwright end-to-end scripts (`harness/e2e.py`, `harness/e2e_compliance.py`) in Demonstration Mode | **47 / 47** and **27 / 27** checks pass |
| Excel engine | Read the original `WACS -standardized form.xlsx`; export → re-import round trips; files opened with openpyxl | All 40 monthly values and 43 WACS sub-categories parsed; formulas and merges preserved |
| PDF engine | Generated reports rasterized and inspected | Logo unaltered, aspect ratio kept, headers repeat across pages |

**Not verified here (run these on your machine):** `npm install`, `npm run build` (Next.js compile + its own type check against the real `@types/react`), and Supabase mode (needs a Supabase project). Do these before presenting; see README → *Run locally*.

## End-to-end checks (harness/e2e.py)

- Seed: 10 AOP activities and 11 KPIs from the AOP document; 40 reference values from the workbook
- WACS: day dates auto-fill; live sub-totals; invalid numbers block saving; submit blocked while Day 3–5 empty; draft saved and entries persisted; grand total shown; edit → submit; Excel (standardized layout) and PDF downloads; import of the original workbook creates a draft (building read from cell A4); delete with confirmation
- AOP: record accomplishment; status auto-moves to Ongoing; progress 40 % (2 of 5); confirmed status change to Completed; evidence upload linked to the activity; evidence download byte-identical
- Documents: blocked file type; search; replace increments version; delete
- PCO: required-field and cross-field validation; officer created; renewal date = accreditation + 3 years; mark compliance record submitted
- Monthly log: edit cell → saved; Excel export
- Reports: AOP accomplishment, PCO compliance, document register, monthly waste — each PDF and Excel
- Persistence after reload; dashboard reflects changes; audit log populated
- Roles: Viewer sees no create/upload/delete and is blocked from create pages; Authorized Personnel can create but not delete
- Mobile (390 px): navigation drawer works; no horizontal page overflow
- No console or page errors during the whole run

## Environmental compliance checks (harness/e2e_compliance.py)

- 3 EMB permits seeded as real records; PSU-GLH campus named in full
- Upgrade: browser data saved by the earlier version receives the permits and new sample records, and "PSU-GLH" is renamed
- Permit page: expiry, effluent standards; SMR schedule creates 4 records due Apr 15 / Jul 15 / Oct 15 / Jan 15 and is not duplicated
- Effluent results: exceedance flagged while typing; saving opens a linked 24-hour exceedance incident report
- Scanned permit upload gets the permit's document category
- Policy inspection: all items must be rated; findings required when non-compliant; recognition blocked when any item is non-compliant
- Event plan approval records reviewer and date
- Disposition log: special waste cannot be recorded as sold/composted/LGU-collected; entry saved
- Waste disposition, EMB permits and policy compliance reports: PDF and Excel
- Dashboard shows permits and SMR deadlines; Viewer cannot create inspections, generate SMR records or record results
- No console or page errors

## QA checklist

- [x] Project runs (harness build of the real source)
- [ ] Project runs with `npm run dev` on your machine — *to confirm after `npm install`*
- [x] Existing functionality preserved (the project folder had no prior code; reference files kept unchanged)
- [x] PSU logo integrated unaltered (sidebar, login, dashboard, printable reports, PDFs, favicon)
- [x] PSU branding consistent (tokens in `src/app/globals.css`)
- [x] Dashboard loads; statistics computed from records (sample records flagged)
- [x] Pollution Control Officer module works
- [x] AOP management works
- [x] WACS form reflects the original spreadsheet (same 43 sub-categories, groups, totals, row positions on export)
- [x] WACS records can be saved (draft) and edited and submitted
- [x] Document uploads, downloads, replace, delete work
- [x] Reports can be generated (print, PDF, Excel)
- [x] Excel export works; Excel import works
- [x] PDF export works
- [x] Records persist (Demonstration Mode: browser storage)
- [ ] Records persist in Supabase — *requires a Supabase project*
- [x] Search, filtering, sorting, pagination work
- [x] Responsive layout works (desktop, tablet, 390 px phone)
- [x] No major console errors
- [ ] Production build succeeds — *run `npm run build`; not possible in the build environment*

## Re-running the harness (optional, for developers)

The harness bundles the real `src/` with small shims for `next/link`, `next/navigation` and icons. It needs Node, esbuild, tailwindcss v4, React 19, Python Playwright and Chrome. It is not needed to run the app.
