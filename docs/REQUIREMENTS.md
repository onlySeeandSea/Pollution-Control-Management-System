# Requirements Extraction Report
## Pollution Control Management System (PCMS) — Pangasinan State University

This report records what was extracted from the three reference documents and how each item is represented in the system. It separates **what the documents state** from **what the system adds** (marked *system-defined*) so that no prototype convention is mistaken for institutional policy.

Reference files (kept unchanged in `docs/reference/`):

| File | Type | Content |
|---|---|---|
| `JD-PSU -Pollution-Control OfficerFinal.docx` | Job Description Manual (Revision Code 01) | Campus Pollution Control Officer job description |
| `AOP for WMPC 2028.docx` | Annual Operational Plan | 2028 AOP of the Waste Management and Pollution Control Office (WMPC) |
| `WACS -standardized form.xlsx` | Workbook, 2 sheets | Monthly waste classification log + 5-day Waste Analysis and Characterization Study sheet |
| `psu logo.jpg` | 960×959 JPEG | Official seal (royal blue `#1c32cc`-range and gold `#f5c518`-range on white) |
| `Policy on Waste - Revised 3-10-26 march 11 2026.docx` | University policy (added in iteration 2) | PSU Policy on Waste Management and Pollution Control |
| `HWG-registration-certificate.pdf` | EMB Region 1 certificate | Hazardous Waste Generator Registration, PSU-GLH |
| `PTO-certificate.pdf` | EMB Region 1 permit | Permit to Operate — Air Pollution Source and Control Installations, PSU-GLH |
| `wwdp-permit.pdf` | EMB Region 1 permit | Wastewater Discharge Permit, PSU-GLH |
| `Process Flow-Waste Management- 8-20-26.docx` | Process Manual, Lingayen Campus (iteration 3) | Waste Disposal procedure, records retention, definitions |

Extraction method: `pandoc` and `python-docx` for the DOCX files, `openpyxl` for the workbook (cell values, merged ranges, data validations, defined names, fonts). The script is in `scripts/extract_reference.py`.

---

## 1. Job Description — Campus Pollution Control Officer

### 1.1 Header (document control)
- Manual: *Job Description Manual, Pangasinan State University*
- Section: *Administration and Finance Management*
- Job Title: *Campus Pollution Control Officer*
- Revision Code: 01 · Effectivity Date: **blank in source** · JD code: `JD-PSU-` (**number blank in source**)

### 1.2 Reporting lines
- The campus-level PCO reports to the **Campus Administrative Officer** (the *Managing Head* of the campus-level PCO) **and** to the **Head of Waste Management and Pollution Control Office**.
- Reporting staff: **None**.

### 1.3 Key responsibilities (18 duties, verbatim numbering kept in `src/lib/reference/pco-jd.ts`)
1. With the Managing Head, ensure compliance with PD 1586, RA 6969, RA 8749, RA 9003, RA 9275, their IRRs and other rules.
2. Formulate campus-level policies aligned with DENR-EMB compliance mandates.
3. Identify significant environmental aspects/impacts; recommend mitigating measures for the Environmental Management Plan and Contingency Plan.
4. Attend to permitting and registration requirements before construction/installation/operation of pollution sources and control facilities.
5. Ensure proper operation and maintenance of environmental management facilities: (a) wastewater treatment facilities; (b) air pollution control devices (DAO 2000-03); (c) hazardous waste storage areas; (d) solid waste segregation/management facilities (MRFs, sanitary landfills, composting); (e) environmental monitoring devices (CEMS, air monitoring stations, effluent flow meters, groundwater wells, others).
6. Ensure offsite hazardous waste disposal is covered by a Permit to Transport, a hazardous waste manifest signed by transporter and TSD facility, and a Certificate of Treatment (COT); submit copies to the EMB Regional Office (DAO 2004-36).
7. Monitor ECC conditions and EMMP/EPRMP commitments; report in the **Compliance Monitoring Report (CMR)**.
8. Monitor installation/construction of pollution source and control facilities vs. National Emission Standards and NAAQS; report in the **Self-Monitoring Report (SMR)**.
9. Monitor operation/maintenance of pollution control facilities vs. Effluent Standards; report in the SMR.
10. Monitor chemical use (Priority Chemicals List, Chemical Control Orders) and solid/hazardous waste generation; submit in the SMR and the PCL Compliance Certificate.
11. Promptly submit CMRs and SMRs — accomplished and signed by the PCO, approved and certified by the Managing Head, and notarized.
12. Report in writing **within 24 hours** of: (a) breakdown of a pollution source/control facility or monitoring instrument; (b) releases of chemicals or hazardous wastes to environmental media.
13. Report in writing **within 24 hours** of securing laboratory/online-monitoring results showing any exceedance of effluent/emission standards. The report shall include: (a) date/time of incident; (b) cause(s); (c) description including estimated amount released and interim/contingency measures.
14. Submit to the Pollution Adjudication Board a copy of the SMR received by EMB if the campus has a pending case.
15. Attend technical conferences, hearings and meetings as authorized representative.
16. Act as liaison officer to EMB and keep abreast of DENR requirements.
17. Initiate and intensify environmental management activities, including awareness campaigns.
18. Participate in multi-partite monitoring team activities and meetings, where applicable.

Joint and several liability of the PCO and the Managing Head for violations is stated in the source.

### 1.4 Decision-making authority
Impose sanctions on noncompliant units (campus level); implement and enforce pollution-control policies; coordinate with officers on pollution prevention; directly initiate corrective measures/response protocols.

### 1.5 Minimum qualifications
- Basic: (a) Filipino citizen, legal age, good moral character, mentally and physically healthy; (b) full-time employee of the establishment; (c) completed the Basic PCO Training Course by an EMB-recognized organization within the last 3 years.
- **Category A campuses** (any of): graduate of a related technical course; reached 3rd year tertiary; ≥3 years with the establishment in a supervisory/responsible position.
- **Category B campuses** (any of): licensed engineer/chemist with ≥2 years environmental-management experience; engineering/physical/natural-science professional with ≥3 years; other professional with ≥5 years.
- **Uncertainty:** the JD does not say which PSU campuses are Category A or B. The system lets the user set the category per officer.

### 1.6 Training and continuous education
- Mandatory 40-hour Basic PCO Training from a DENR-EMB accredited institution.
- PCO accreditation and **renewal every 3 years**.
- Attendance at regular PCO trainings and conferences.

### 1.7 Competencies (desired level 4 for every item; legend 1–5)
Core: People's Champion; Continuous-Innovative Learner; Community Developer. Knowledge: environmental laws. Organizational knowledge (4 items). Strategic and organizational planning (4 items). Skills: oral and written communication; computer literacy; problem solving; coordination. Behavioral indicators are listed in the source and shown read-only in the system.

### 1.8 What the system stores for this module
| Record | Source basis |
|---|---|
| PCO profile (campus, category A/B, employment, qualifications checklist, reporting lines) | §1.2, §1.5 |
| Trainings (40-hr Basic PCO, refresher, conferences) | §1.6 |
| Accreditation date/number → computed 3-year renewal date | §1.6 |
| Competency assessment (rating 1–5 vs desired 4) | §1.7 |
| Compliance submissions (CMR, SMR, PCL Compliance Certificate, HW manifest, COT, Permit to Transport, permits/registration, PAB submission) | Duties 4, 6, 7–11, 14 |
| Incident / exceedance reports with 24-hour deadline check | Duties 12–13 |
| Environmental management facilities register (types a–e) | Duty 5 |
| Meetings, conferences, awareness campaigns, multipartite monitoring | Duties 15–18 |

---

## 2. Annual Operational Plan — WMPC 2028

### 2.1 Header and signatories
- Republic of the Philippines · Pangasinan State University · Lingayen, Pangasinan
- **2028 Annual Operational Plan — Waste Management and Pollution Control Office**
- Strategic goal row: **SG3: Effective and Efficient Governance and Financial Management**
- Key Result Area: **KRA 3.4.2 Pollution Source and Control Management**
- Prepared by: **Lina T. Cancino, PhD** — Head, Waste Management and PCO
- Noted: **Claro S. Sidson, Jr., EdD** — Director, General Services

### 2.2 Table columns (preserved as fields)
SDG/CHED Goal/ILO/SG · Key Result Area · Objectives · Strategies · Programs/Projects/Activities · Key Performance Indicator (KPI) · Baseline Data 2027 · Quarterly Plan Targets (1st, 2nd, 3rd, 4th) · Total · Expected Outcome/Outputs · Responsible Work Units · University/Campus.

**Uncertainty:** the *SDG/CHED Goal/ILO/SG* column is empty for every activity row in the source. It is kept as an optional field.

### 2.3 Activities (10 rows, 11 KPIs) — seeded verbatim in `src/lib/reference/aop-2028.ts`
| # | Objective (short) | KPI | Baseline 2027 | Q1 | Q2 | Q3 | Q4 | Total | Responsible | Level |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Attendance in DENR-EMB R1 meetings on Air/Water Quality Monitoring | (A) meetings attended — Air Quality Monitoring | 4 | 1 | 1 | 1 | 1 | 4 | WMPC | University |
|   |   | (B) meetings attended — Water Quality Monitoring | 4 | 1 | 1 | 1 | 1 | 4 | | |
| 2 | Newly designated PCOs attend 40-hr Basic Training | PCOs who completed the course | 15* | 10 | | | | 10 | WMPC, PCOs, OP and Accounting and Finance | Campus |
| 3 | New Managing Heads attend 8-hr Basic Training | MHs who completed the course | 12* | 9 | | | | 9 | WMPC, MH, OP and Accounting and Finance | Campus |
| 4 | Accreditation of campus PCOs | Accredited PCOs | 11 | 9 | | | | 9 | WMPC, AdOs and PCOs, Accounting and Finance | Campus |
| 5 | Regular water quality monitoring (PNSDW) | Campuses that conducted monitoring | 9 | 9 | sustain | sustain | sustain | 9 | WMPC, OP and Accounting and Finance | Campus |
| 6 | MOA between campuses and LGUs | Campuses with approved MOA | 6 | | | 3 | | 3 | WMPC/LGUs | Campus |
| 7 | Conduct waste profiling | Campuses that conduct waste profiling | 3 | 9 | sustain | sustain | sustain | 9 | WMPC, PC, Utility | Campus |
| 8 | Inventory of expired chemicals/HW; Hazardous Waste Room | Campuses that identified HW and established HW area | 2 (temporary facility) | | 3 | 3 | 3 | 9 | WMPC, PCO, Utility Personnel and Housekeeping | Campus |
| 9 | Compost pits/piles | Campuses with compost pits/piles | 4 | | 2 | 3 | | 5 | WMPC, PCO, Housekeeping, Engineering | Campus |
| 10 | Materials Recovery Facility | Campuses with MRF | 2 | | 1 | 3 | 3 | 7 | WMPC, PCO, Engineering | Campus |

\* Baseline notes kept verbatim (e.g. "The PCOs who had already undergone the required training were reassigned to other designations", "Two MH were already retired").

### 2.4 Derived rules (system-defined, documented here)
- **Quarter periods for 2028:** Q1 Jan–Mar, Q2 Apr–Jun, Q3 Jul–Sep, Q4 Oct–Dec.
- **"sustain"** quarterly targets (activities 5 and 7) are treated as *maintain the Q1 level*. Progress for these KPIs uses the **latest** reported quarterly value against the total, not the sum. All other KPIs are **cumulative** (sum of quarterly actuals vs total).
- **Status values** — *Not Started, Ongoing, Completed, Delayed* — are **not in the AOP**; they are a system convention from the project brief. *Delayed* is set by the user; the system also shows a computed "behind schedule" hint when cumulative actual is below cumulative target for quarters already ended.
- **Uncertainty:** activity 6's expected outcome says "9 campuses have approved MOA" while the total target is 3 (baseline 6 + 3 = 9). Both are stored as written.
- **Uncertainty:** activity 10's outcome says "9 campuses have MRF"; baseline 2 + target 7 = 9. Stored as written.

---

## 3. WACS Standardized Form (workbook)

### 3.1 Sheet `WASTE CLASSIFICATION` (A1:P64)
- Title: *Waste Classification*. Header row: **Month** → January … December; second row: **Office Building · Waste Classification · Amount** (per month).
- **12 buildings** (merged 5-row blocks, rows 5–64): Admin Building, Educ. Building, Academic Building, Techvoc. Building, Legacy Building, Grand Building, Oval Field Building, Science Lab Building, NatSci Building, Infirmary Building, Convention Hall, Registar Building *(spelling in source)*.
- **5 waste classifications** per building: Biodegradable, Recyclable, Residual Waste *(source spells "Resdidual")*, Hazardous Waste, Special Waste.
- Values are text such as `"29 kilos"`, `"8.4 kilos"`, `"None"`. Only January and February are filled, for Admin, Educ., Academic and Techvoc. buildings.
- Data validation entries exist on A1, B4, C4, D4:O4 but have **no type or list** (empty rules). Defined names `Done`, `Done_Jan`…`Done_Dec` all point to `#REF!` (broken). Neither carries usable rules.
- **No year** is stated on the sheet.

**System handling:** stored as numeric kilograms (`"None"` → 0 kg; blank → not recorded). The source spellings "Resdidual" and "Registar" are displayed corrected as "Residual Waste" and "Registrar Building"; the import routine accepts both spellings. The reference values are seeded with `source = "WACS -standardized form.xlsx"` and **year 2025 marked as assumed** (the only date in the workbook is "April 7, 2025" on the WACS sheet) — verify before treating as official.

### 3.2 Sheet `WACS ` (A1:K66) — 5-day characterization sheet
Columns: **Building** · **Waste Category** · **Sub-Category** · **WEIGHT (kg)** → Day 1, Day 2, Day 3, Day 4, DAY 5, Total. Column A is a single merged cell (A4:A65) containing `"PSU April 7, 2025"` — i.e. location and date of the study, under the header "Building".

Structure (all labels preserved in `src/lib/reference/wacs-form.ts`):

| Waste Category | Sub-category group | Items | Row type |
|---|---|---|---|
| BIODEGRADABLES | — | Food/Kitchen Waste; Garden/Park Waste; Agri/Farm Waste; Livestock Waste | SUB-TOTAL |
| RECYCLABLES | PAPER | Selected White Ledger; Old Newspaper; Old Corrugated Cartons; Mixed Paper; Used Beverages Cartons | TOTAL |
| | PLASTICS | PET; HDPE; PVC; LDPE; PP; PS; Others (specify) | TOTAL |
| | GLASS | Bottles; Flat Glass; Cullets | TOTAL |
| | METALS | Tin; Aluminum; Steel; Copper | TOTAL |
| | | | SUB-TOTAL |
| RESIDUAL WITH POTENTIAL FOR RECYCLING | FLEXIBLE PLASTICS | Grocery & Food Bags; Pouches/Sachets/Wrappers; Drinking Straw; Tarpaulins | TOTAL |
| | — | Leather; Rubber; Textile; Others (specify) | SUB-TOTAL |
| RESIDUAL FOR DISPOSAL | — | Sanitary Composites; Soiled Paper; Soiled Plastic Films; Others (specify) | SUB-TOTAL |
| SPECIAL WASTES | HAZARDOUS WASTE | WEEE; Household Healthcare Waste; Lighting; Chemicals & their Containers | TOTAL |
| | — | Healthcare Waste – Hospitals, Clinics, etc. | |
| | BULKY WASTES | Bulky Yard Waste; Construction/Disaster Debris; Rubber Tire | TOTAL |
| | | | SUB-TOTAL |
| **TOTAL** (grand) | | | |

- **The workbook contains no formulas**; every TOTAL / SUB-TOTAL / Total cell is empty. The system computes them (row total = Day 1…Day 5; group TOTAL = sum of its items; category SUB-TOTAL = sum of its items; grand TOTAL = sum of sub-totals). Composition percentage (item total ÷ grand total) is a **derived** figure shown as such.
- "OTHERS (SPECIFY)" rows get a free-text "specify" field.
- The sheet is empty (template); no WACS weights exist in the source. Any 5-day study data in the demo is **SAMPLE** and labeled.

---

## 3A. EMB permits and registrations (iteration 2)

All three documents are issued to **PANGASINAN STATE UNIVERSITY GOLDEN LION TRAINING CENTER AND BUSINESS HOTEL**, Alvear St., Lingayen — this identifies the **"PSU-GLH"** named in the AOP. The campus list now reads "PSU-GLH (Golden Lion Training Center and Business Hotel)".

| Document | Number | Basis | Issued | Expiry | Key content stored |
|---|---|---|---|---|---|
| Hazardous Waste Generator Registration | OL-G-R1-55-061662 | RA 6969; DAO 2013-22 Ch. 3 | Jan 31, 2025 | **none stated** | 8 waste classes with waste numbers (M506, H802, I102, I101, I104, D406, D402, J201); 4 conditions; signatory Engr. Nicanor C. Esteban |
| Permit to Operate (air) | PTO-OL-R01-2024-07094 (New) | RA 8749 Part IV Rule XIX | Aug 5, 2024 | Aug 5, 2029 | 8 conditions; annex: ID 471321 Diesel Generating Set 473.0 kW, Cummins, diesel, APCD "---"; fees and O.R. numbers |
| Wastewater Discharge Permit | DP-R01-24-12363 (New) | RA 9275 Sec. 14 Art. 2 | Dec 10, 2024 | Dec 10, 2029 | 10 conditions; flow ≤ 1.535 m³/day to septic tank; receiving body Lingayen Gulf, Class SB; 7 effluent standards (BOD 30 mg/L, Fecal Coliform 200 MPN/100mL, Ammonia 3, Nitrate 20, Phosphate 2, Oil & Grease 5, Surfactants 3 mg/L); fees |

Obligations derived and tracked:
- **Quarterly SMR**, submission 1–15 April/July/October/January (PTO cond. 7, WWDP cond. 3) → "Create SMR records" generates compliance records with due dates (15th).
- **HWG SMR** within 15 days after every reporting period — the period is **not stated** on the certificate; quarterly is offered as an assumption to confirm with EMB.
- **Annual effluent sampling** and **desludging ≤ 1 year** (WWDP cond. 8) → effluent results module; values above a standard automatically open a **24-hour exceedance incident report** (JD duty 13).
- **Renewal on or before expiry** (PTO cond. 3, WWDP cond. 10) → status Valid / Renewal due soon (≤ 180 days, system-defined) / Expired; dashboard reminders.
- Accredited/designated PCO required (PTO cond. 6, WWDP cond. 9) — linked to the PCO module.

Finding: JD duty 6 cites **DAO 2004-36**; the HWG certificate states that **DAO 2013-22 revised DAO 2004-36**. The JD text is kept as written and the note is shown in the PCO module.

## 3B. Policy on Waste Management and Pollution Control (iteration 2)

"Green PSU for a Greener Future" program, MO No. 60 s. 2024; revised 3-10-26 (March 11, 2026); effective upon BOR approval and publication. Prepared by Lina T. Cancino, PhD; noted by Claro S. **Sison**, Jr., EdD; recommending approval Dr. Jeanilyn L. Villanueva; approved Dr. Elbert M. Galas.

| Provision | Integrated as |
|---|---|
| II.1–II.3, II.5, II.6, II.9–II.13 | Read-only policy reference; items of the **policy compliance inspection** checklist |
| II.4 Event Waste Management Plan, reviewed/approved/noted by the Campus SWMPC Coordinator before the activity | **Event waste plans** with Submitted → Noted / Approved / Returned workflow and post-event clean-up flag |
| II.7 four segregation categories; weigh and record all waste incl. sold to junk shops, composted, recycled, stored in MRF / HW facility; monthly and quarterly reports for UI GreenMetric, SMR and QMR | **Waste disposition log** (WACS module) with quarterly summary report; computed share sold/composted/recycled |
| II.8 HW identified, coded, stored in HW room until HW ID and hauler MOA | Validation: Special waste cannot be recorded as sold/composted/LGU-collected; HWG waste numbers shown on the permit page |
| II.7 MOA with LGU | Already AOP activity 6 |
| II.11 compost pits | Already AOP activity 9 |
| IV.1 monitoring form/tool | **Policy inspections** (17-item checklist, Compliant / Non-compliant / N/A, findings, corrective actions, follow-up) |
| IV.2 Certificate of Appreciation | "Recommend for recognition" (only when no item is non-compliant) |
| III sanctions; IV.3 responsible officials | Reference text |

Notes and uncertainties:
- The policy defines **four** categories (Residual, Biodegradable, Recyclable, Special — special includes hazardous); the WACS monthly sheet uses **five** (Hazardous separate). Both are kept as written; the disposition log uses the policy's four.
- The policy uses the title **Campus Coordinator for Solid Waste Management and Pollution Control (SWMPC)**; the JD uses **campus-level PCO**. Whether these are the same designation is not stated.
- **Spelling conflict:** the AOP prints "CLARO S. **SIDSON**, JR. EdD"; the policy prints "CLARO S. **SISON**, JR., EdD". The AOP report keeps the AOP spelling (editable in Settings → Report signatories). Confirm the correct name.
- The 17-item checklist is system-defined (each item restates a provision); the policy leaves the form design to the coordinator (IV.1).
- The policy infographic attached to the document is shown on the policy page (`public/policy-infographic.jpg`).

## 3C. Process Manual — Waste Disposal (iteration 3)

Header: Process Manual, PSU Lingayen Campus · Section: Waste Management and Pollution Control · Subject: Waste Disposal · Revision Code 01 · code "PM-PSU-" and effectivity date **blank in source**. Signature blocks: Prepared by Head, WMPC; Reviewed by CED / VPAFM; Approved by President (names blank).

The activity flow exists only as drawing shapes in the document; the labels were extracted from the shapes and the layout checked on a rendered copy.

| Step | Responsible | Integrated as |
|---|---|---|
| Start → Collect waste and transport into the MRF → Segregate into sacks or segregation cages → **Identify waste** (decision) | Utility Personnel; Utility Personnel / SWMPC Coordinator | Interactive flowchart (Environmental Compliance → Waste disposal process) |
| **A Biodegradable**: weigh and record → compost through composting facility → End | Utility Personnel / SWMPC Coordinator | Disposition log route A = "Composted / processed into fertilizer" |
| **B Residual and other non-recyclable**: weigh and record → coordinate with the LGU for disposal → End | same | Route B = "Collected by LGU" |
| **C Recyclable**: weigh and record → coordinate with the junk shop owners (accredited) → record and keep documents (logbook, collection records, disposal manifests) → End | same | Route C = "Sold to junk shop" / "Recycled" / "Stored in MRF" |
| **D Hazardous / special**: label or code by type (and log quantity) → store in the designated HW storage area → turn over to accredited HW transporter / TSD facility (retain records) → End | same | Route D = "Stored in Hazardous Waste Facility" / "Released to accredited HW transporter / TSD facility"; a label/code or manifest reference is required |

Records (§4): Logbook of the Utility Personnel; Monthly Report and Quarterly Report — location Office of the Coordinator of SWMPC, criteria AACCUP SUC Leveling, **10 years**, **shredding**. Integrated as Document Management categories with a computed "Keep until" date (upload date + 10 years) in the list and the document register.

References (§5): MOA between PSU and LGU; RA 9003; PSU Memorandum Order No. 060, s. 2024 (same MO as the waste policy).

Notes and uncertainties:
- Source typos in shape labels — "WEIGHT AND RECORD" and "LABEL **OF** CODE" — are shown corrected ("Weigh", "Label or code"); the original wording is kept as a tooltip.
- The manual is for **Lingayen Campus**; whether it applies to all campuses is not stated.
- Definitions match the policy's four categories (biodegradable, recyclable, residual, special).
- Disposition entries recorded on a different route than prescribed are not blocked (except hazardous waste, per Policy II.8); they are shown as "recorded on another route" in the log and the quarterly report.

## 4. Relationships between the documents
- **JD → AOP:** AOP activities 2–4 (PCO/MH training, PCO accreditation) operationalize JD §1.5–1.6; activity 1 (DENR-EMB meetings) matches duties 15–16; activities 8–10 (HW area, compost, MRF) match duty 5(c)–(d) and duty 6; activity 5 (water quality) matches duties 9 and 13.
- **AOP → WACS:** activity 7 *Conduct Waste Profiling* ("identify and measure the types of waste generated by each campus"; outcome "conducted waste characterization and identification") is the AOP activity the WACS form serves. The system links WACS studies to this activity as evidence.
- **JD → WACS:** duty 10 (monitor generation of solid and hazardous wastes) is supported by WACS data.

## 5. Document-to-module mapping (validated)
| Reference document | System module | Integration |
|---|---|---|
| JD — Campus PCO | Pollution Control Officer | Duties catalogue (read-only), officer profiles, qualifications checklist, trainings & 3-year accreditation tracking, competency assessment, compliance submissions (CMR/SMR/etc.), 24-hour incident reports, facilities register |
| AOP for WMPC 2028 | Annual Operational Plan | Plan header & signatories, 10 activities / 11 KPIs verbatim, quarterly targets, accomplishments per quarter, evidence uploads, status, planned-vs-actual progress, accomplishment report |
| WACS standardized form | WACS Management | (1) 5-day WACS digital form with the exact category tree and computed totals; (2) monthly waste-classification log (12 buildings × 5 classes × 12 months); analytics; Excel import/export in the original layout; PDF |
| PSU logo | Branding | Sidebar, login, dashboard header, printable reports, PDF headers |
| All | Documents, Reports, Dashboard | Repository with categories drawn from the JD/AOP; institutional reports; dashboard indicators |

## 6. Workflows identified
1. **AOP monitoring:** open plan → select activity → record quarterly accomplishment per KPI (actual value, date, narrative, remarks) → attach evidence → update status → progress recalculates → dashboard → accomplishment report.
2. **WACS study:** create study (campus, location/building, start date) → enter Day 1–5 weights per sub-category → validation (non-negative numbers, required header fields) → save draft → submit → analytics → export Excel (original layout) / PDF.
3. **Monthly waste classification:** choose year & campus → fill building × classification × month grid → save → trends.
4. **Compliance submission (PCO):** create CMR/SMR/etc. with period and due date → attach file → mark submitted with date → overdue flagging.
5. **Incident report (duties 12–13):** record incident date/time, type, cause, description, estimated amount released, interim measures → reported-to-EMB timestamp → 24-hour compliance check.
6. **Documents:** upload → category → link to AOP activity / WACS study / PCO record → view, download, replace (version increments).

## 7. Roles (proposed, system-defined)
The documents name positions, not system roles. Positions named: PCO, Managing Head (Campus Administrative Officer), Head of WMPC, Director of General Services, responsible work units (WMPC, OP, Accounting and Finance, AdOs, Utility, Housekeeping, Engineering, LGUs).

| Role | View | Create/Edit | Delete | Upload | Reports | Users & settings |
|---|---|---|---|---|---|---|
| Administrator | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Pollution Control Officer | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Authorized Personnel | ✓ | ✓ | — | ✓ | ✓ | — |
| Viewer | ✓ | — | — | — | ✓ | — |

## 8. Database entities
See `docs/DATABASE.md` for the ERD and `supabase/migrations/` for DDL. Entities: profiles, app_settings, pco_officers, pco_trainings, compliance_records, incident_reports, env_facilities, aop_plans, aop_activities, aop_indicators, aop_accomplishments, wacs_studies, wacs_entries, waste_generation_logs, documents, audit_logs.

## 9. Reporting requirements
- AOP accomplishment report (per quarter / whole year) with Prepared by / Noted signatories from the AOP (configurable).
- AOP implementation status report.
- WACS study report (original layout + computed totals + composition %).
- Monthly waste generation summary (building × classification × month).
- PCO compliance report (submissions, overdue items, incidents with 24-hour check, accreditation status).
- Document register.
Outputs: on-screen printable layout, PDF, Excel.

## 10. Open items to confirm with PSU
7. Correct spelling of the Director, General Services: "Sidson" (AOP) or "Sison" (policy).
8. SMR reporting period for the Hazardous Waste Generator registration (not printed on the certificate).
9. Whether the Campus SWMPC Coordinator (policy) and the campus PCO (JD) are the same designation.
10. Whether other campuses hold their own permits/registrations (only PSU-GLH documents were provided).
11. Process Manual code number and effectivity date (blank), and whether the Lingayen Campus process applies university-wide.

1. Category A/B classification of each campus (JD §1.5).
2. Year of the monthly values in the `WASTE CLASSIFICATION` sheet (seeded as assumed 2025).
3. Whether "Building" on the WACS sheet should be a campus, a building, or both (system stores campus + building/area + date).
4. Official list of buildings per campus (the sheet lists 12 buildings without naming the campus).
5. Signatories for WACS and PCO reports (not stated; left configurable and blank by default).
6. Effectivity date and JD number of the JD (blank in source).
