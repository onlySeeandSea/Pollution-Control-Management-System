# Database Architecture

PostgreSQL (Supabase). DDL: `supabase/migrations/0001_schema.sql`, RLS: `0002_rls.sql`, Storage: `0003_storage.sql`, permits & policy: `0004_permits_policy.sql`.
In Demonstration Mode the same entities are kept in the browser (localStorage / IndexedDB) with identical field names (camelCase in the app, snake_case in SQL; the repository converts).

## Entity–relationship diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "has"
  PCO_OFFICERS ||--o{ PCO_TRAININGS : "completes"
  PCO_OFFICERS |o--o{ COMPLIANCE_RECORDS : "prepares"
  PCO_OFFICERS |o--o{ INCIDENT_REPORTS : "reports"
  AOP_PLANS ||--o{ AOP_ACTIVITIES : "contains"
  AOP_ACTIVITIES ||--o{ AOP_INDICATORS : "measured by"
  AOP_INDICATORS ||--o{ AOP_ACCOMPLISHMENTS : "actual per quarter"
  AOP_ACTIVITIES ||--o{ AOP_ACCOMPLISHMENTS : "has"
  WACS_STUDIES ||--o{ WACS_ENTRIES : "5-day weights per sub-category"
  DOCUMENTS }o--o| AOP_ACTIVITIES : "evidence (linked_type/linked_id)"
  DOCUMENTS }o--o| WACS_STUDIES : "field sheets"
  DOCUMENTS }o--o| PCO_OFFICERS : "certificates"
  DOCUMENTS }o--o| COMPLIANCE_RECORDS : "CMR/SMR files"
  DOCUMENTS }o--o| INCIDENT_REPORTS : "attachments"
  ENV_PERMITS ||--o{ MONITORING_RESULTS : "effluent results"
  MONITORING_RESULTS |o--o| INCIDENT_REPORTS : "exceedance opens"
  DOCUMENTS }o--o| ENV_PERMITS : "scanned permit"
  DOCUMENTS }o--o| EVENT_WASTE_PLANS : "plan file"
  DOCUMENTS }o--o| POLICY_INSPECTIONS : "photos"

  PROFILES { uuid id PK; text email; text full_name; text role; text campus }
  APP_SETTINGS { text id PK "always 'app'"; jsonb campuses; jsonb buildings; text aop_prepared_by; text aop_noted_by }
  PCO_OFFICERS { uuid id PK; text full_name; text campus; text campus_category "A|B"; date accreditation_date; date basic_training_date; jsonb qualifications; jsonb competency_ratings }
  PCO_TRAININGS { uuid id PK; uuid officer_id FK; text training_type; date date_completed; numeric hours }
  COMPLIANCE_RECORDS { uuid id PK; uuid officer_id FK; text record_type; int duty_no "JD 1-18"; date due_date; date submitted_date; text status }
  INCIDENT_REPORTS { uuid id PK; uuid officer_id FK; text incident_type; timestamptz occurred_at; timestamptz reported_to_emb_at; text causes; text estimated_amount_released; text interim_measures }
  ENV_FACILITIES { uuid id PK; text campus; text facility_type "JD duty 5 a-e"; text condition }
  AOP_PLANS { uuid id PK; text title; int year; text strategic_goal; text key_result_area; text prepared_by; text noted_by }
  AOP_ACTIVITIES { uuid id PK; uuid plan_id FK; int seq; text objective; text strategy; text ppa; text expected_outcome; text responsible_units; text level; text status }
  AOP_INDICATORS { uuid id PK; uuid activity_id FK; text label; text baseline; text q1; text q2; text q3; text q4; text total; text aggregation "sum|sustain" }
  AOP_ACCOMPLISHMENTS { uuid id PK; uuid activity_id FK; uuid indicator_id FK; int quarter; numeric actual_value; date implementation_date }
  WACS_STUDIES { uuid id PK; text title; text campus; text building; date start_date; jsonb day_dates; text status }
  WACS_ENTRIES { uuid id PK; uuid study_id FK; text item_code; jsonb days "5 weights kg"; text specify }
  WASTE_GENERATION_LOGS { uuid id PK; int year; text campus; text building; text classification; int month; numeric amount_kg }
  DOCUMENTS { uuid id PK; text title; text category; text storage_path; int version; text linked_type; text linked_id }
  ENV_PERMITS { uuid id PK; text permit_type; text permit_no; text campus; date date_issued; date expiry_date; jsonb conditions; bool smr_quarterly; jsonb waste_classes; jsonb equipment; jsonb effluent_limits }
  MONITORING_RESULTS { uuid id PK; uuid permit_id FK; date sample_date; date results_date; jsonb values; text incident_id }
  POLICY_INSPECTIONS { uuid id PK; text campus; text unit; date inspection_date; jsonb ratings "17 policy items"; bool recommend_for_recognition }
  EVENT_WASTE_PLANS { uuid id PK; text event_name; text organizer; date event_date; text status; text reviewed_by }
  WASTE_DISPOSITIONS { uuid id PK; text campus; date disposition_date; text category "policy 4 categories"; text disposition; numeric quantity_kg }
  AUDIT_LOGS { uuid id PK; text actor; text action; text entity; text summary; timestamptz created_at }
```

## Design notes

| Decision | Reason |
|---|---|
| `aop_indicators` separate from `aop_activities` | Activity 1 of the AOP has two KPIs (A: Air, B: Water Quality Monitoring). |
| Quarterly targets stored as **text** | The AOP uses the value `sustain`; numbers are parsed for progress. |
| `aggregation` = `sum` or `sustain` | Cumulative KPIs vs maintained levels (activities 5 and 7). |
| `wacs_entries.item_code` + `days jsonb` | One row per sub-category of the WACS sheet (43 items); the 5 daily weights travel together. Totals/sub-totals are **computed**, never stored (the source form has no stored totals either). `unique(study_id, item_code)`. |
| `waste_generation_logs` unique (year, campus, building, classification, month) | One amount per cell of the WASTE CLASSIFICATION sheet. |
| Documents link by `(linked_type, linked_id)` | One repository serves AOP, WACS and PCO records; deleting a record unlinks (does not delete) its files. |
| Permit annexes as jsonb (`waste_classes`, `equipment`, `effluent_limits`, `conditions`, `fees`) | Each permit type has a different annex; they are always read with the permit. |
| `monitoring_results.values` jsonb + `incident_id` | Results are checked against the permit's standards at read time; an exceedance creates and links a 24-hour incident report. |
| `is_sample` on every table | Demonstration records are always identifiable and removable in one action. |
| `qualifications` / `competency_ratings` as jsonb | Checklists keyed by the JD's items; avoids 16 near-empty columns in a prototype. Can be normalized later. |

## Constraints and indexes
- CHECK constraints on every enumerated value (roles, statuses, levels, quarters 1–4, months 1–12, JD duty 1–18, non-negative weights and amounts).
- Foreign keys cascade for owned children (activity → indicators/accomplishments; study → entries; officer → trainings) and `SET NULL` for references (compliance/incident → officer).
- Indexes on foreign keys, `due_date`, `(campus, start_date)`, `(linked_type, linked_id)`, `category`, and `audit_logs(created_at desc)`.

## Security (RLS)
`public.app_role()` reads the caller's role from `profiles`. Policies: all signed-in users can read; `admin`, `pco`, `personnel` can insert/update; `admin`, `pco` can delete; only `admin` can change settings and roles; the audit log is append-only. Storage bucket `documents` is private with the same rules. The browser only ever uses the public anon key.
