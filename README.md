# Pollution Control Management System — Pangasinan State University

A web-based system for the PSU **Waste Management and Pollution Control Office (WMPC)** that brings together:

- **Pollution Control Officer** — the 18 duties, qualifications, training and competencies from the Campus PCO Job Description; officer profiles with 3-year accreditation tracking; compliance submissions (CMR, SMR, manifests, permits…); 24-hour incident/exceedance reports; environmental facilities register.
- **Environmental Compliance** — the three EMB Region 1 permits of PSU-GLH (HWG registration, Permit to Operate, Wastewater Discharge Permit) with conditions, annexes, expiry tracking and generated quarterly SMR deadlines; effluent results checked against the permit standards (an exceedance opens a 24-hour report); the PSU *Policy on Waste Management and Pollution Control* with a compliance inspection checklist, recognition, and Event Waste Management Plans; the *Waste Disposal* process manual as an interactive flowchart, with its four disposal routes checked in the disposition log and 10-year records retention in Document Management.
- **Annual Operational Plan 2028** — the 10 activities and 11 KPIs of *AOP for WMPC 2028*, quarterly targets vs actual accomplishments, evidence uploads, status, accomplishment reports with the AOP's signatories.
- **WACS Management** — the standardized *Waste Analysis and Characterization Study* form as a digital multi-step form (43 sub-categories × 5 days, computed totals), the monthly *Waste Classification* log, analytics, Excel import/export in the original layout, PDF reports, and the policy's **waste disposition log** (weighed waste by category and where it went, quarterly summary).
- **Document Management**, **Reports and Analytics**, **Dashboard**, **Settings** (lists, signatories, users & roles, data, audit log).

Prototype status: functional; see `docs/TESTING.md` for what was verified and what to run on your machine.

---

## Run locally

Requirements: **Node.js 18.18+** (20 LTS recommended).

```bash
npm install
npm run dev
```

If `npm install` stops with a peer-dependency (ERESOLVE) message, run `npm install --legacy-peer-deps` instead.

Open http://localhost:3000. With no Supabase settings the app starts in **Demonstration Mode**: pick one of the four sample accounts (Administrator, Pollution Control Officer, Authorized Personnel, Viewer). Data is stored in your browser and the first visit loads the reference data from the documents plus clearly marked **SAMPLE** records.

Production check:

```bash
npm run build
npm start
```

> `npm install` and `npm run build` could not be executed in the environment where this was developed (no package registry access). The code was type-checked and click-tested through a test harness instead (`docs/TESTING.md`). If `npm run build` reports anything, it will most likely be a version-specific type detail — fix and re-run.

## Connect Supabase (shared database, real accounts)

1. Create a project at supabase.com.
2. In **SQL Editor**, run in order: `supabase/migrations/0001_schema.sql`, `0002_rls.sql`, `0003_storage.sql`, `0004_permits_policy.sql`.
3. Copy `.env.example` to `.env.local` and fill in **Project Settings → API**:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET=documents
   ```
4. `npm run dev`, then **Sign up** on the login page.
5. Make yourself administrator (SQL Editor):
   ```sql
   update public.profiles set role = 'admin' where email = 'you@psu.edu.ph';
   ```
6. Sign in → **Settings → Data → Load reference data** (AOP 2028, workbook values, EMB permits). Optionally **Load sample data** for a presentation, and remove it later with one click.

Never put the service-role key in a `NEXT_PUBLIC_` variable; the app does not need it.

## Deploy to Vercel

1. Push this folder to a GitHub repository (`.env.local` is git-ignored).
2. In Vercel: **Add New → Project**, import the repository (framework is detected as Next.js).
3. Add the three `NEXT_PUBLIC_…` environment variables (Production and Preview). Leave them out to deploy in Demonstration Mode.
4. Deploy. In Supabase → **Authentication → URL Configuration**, add the Vercel URL to *Site URL* / *Redirect URLs*.

Uploaded files go to Supabase Storage (never the Vercel filesystem).

## Roles

| Role | View | Create / edit | Delete | Upload | Reports | Users & settings |
|---|---|---|---|---|---|---|
| Administrator | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Pollution Control Officer | ✓ | ✓ | ✓ | ✓ | ✓ | |
| Authorized Personnel | ✓ | ✓ | | ✓ | ✓ | |
| Viewer | ✓ | | | | ✓ | |

Enforced in the interface and, in Supabase mode, by row-level security. These roles are proposed — the documents name positions, not system roles.

## Project structure

```
src/
  app/                    Next.js App Router
    login/                sign-in (demo accounts or Supabase Auth)
    (app)/                authenticated area: dashboard, pco, aop, wacs, documents, reports, settings
  components/             ui/ (shadcn-style), layout/, charts/, shared/, pco/, aop/, wacs/
  lib/
    reference/            content extracted from the three reference documents
    data/                 repository (browser storage | Supabase), provider, seed
    export/               XLSX writer/reader, PDF builder, WACS layout import/export
    analytics.ts          AOP progress, WACS totals
    reports.ts            report definitions (HTML / PDF / Excel from one spec)
supabase/migrations/      schema, RLS policies, storage bucket
docs/                     REQUIREMENTS.md, DATABASE.md, TESTING.md, reference/ (original files, unchanged)
public/psu-logo.jpg       official seal (unaltered)
scripts/extract_reference.py   re-runs the document extraction
```

## Technology

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui-style components (class-variance-authority, tailwind-merge) · lucide-react · Supabase (PostgreSQL, Auth, Storage) · JSZip (Excel read/write) · pdf-lib (PDF reports). Charts are lightweight SVG components to avoid extra dependencies.

## Data accuracy notes

- AOP objectives, KPIs, baselines, quarterly targets ("sustain" included), outcomes, responsible units and signatories are verbatim from the AOP.
- The JD's duties, qualifications, training and competencies are verbatim; no duties were added.
- Permit numbers, dates, conditions, waste numbers, equipment and effluent standards are transcribed from the EMB documents. The policy's provisions are kept as written; the inspection checklist that restates them is a system tool (the policy leaves the form to the coordinator).
- The AOP spells the Director of General Services "Sidson", the policy "Sison" — flagged for confirmation.
- The WACS form keeps the workbook's category tree, labels and row positions. The workbook has **no formulas**; all totals are computed and labelled as such.
- The workbook's monthly values have **no year or campus** in the source; they are stored as *assumed 2025* under "Unspecified campus (reference workbook)". The source spellings "Resdidual" and "Registar" are shown corrected.
- Status values (Not Started / Ongoing / Completed / Delayed) and the role model are system conventions, not institutional policy.
- Open questions for PSU are listed at the end of `docs/REQUIREMENTS.md`.
