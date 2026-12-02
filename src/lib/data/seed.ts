import { AOP_2028_ACTIVITIES, AOP_2028_HEADER } from "@/lib/reference/aop-2028";
import { DEFAULT_CAMPUSES } from "@/lib/reference/institution";
import {
  WACS_ITEMS,
  WC_BUILDINGS,
  WC_CLASSIFICATIONS,
  WC_REFERENCE_ASSUMED_YEAR,
  WC_REFERENCE_SOURCE,
  WC_REFERENCE_VALUES,
} from "@/lib/reference/wacs-form";
import { DEMO_ACCOUNTS } from "@/lib/auth/roles";
import { GLH_CAMPUS, REFERENCE_PERMITS } from "@/lib/reference/permits";
import { POLICY_CHECKLIST } from "@/lib/reference/waste-policy";
import type {
  AopAccomplishment,
  AopActivity,
  AopIndicator,
  AopPlan,
  AppSettings,
  ComplianceRecord,
  DocumentRecord,
  EnvFacility,
  EnvPermit,
  EventWastePlan,
  MonitoringResult,
  PolicyInspection,
  WasteDisposition,
  IncidentReport,
  PcoOfficer,
  PcoTraining,
  Profile,
  WacsEntry,
  WacsStudy,
  WasteGenerationLog,
} from "@/lib/types";
import { nowIso, uid } from "@/lib/utils";
import type { DataSnapshot, Repository } from "./repository";

export const REFERENCE_CAMPUS = "Unspecified campus (reference workbook)";
export const SAMPLE_TAG = "SAMPLE — demonstration only";

function base(isSample = false) {
  const t = nowIso();
  return { id: uid(), createdAt: t, updatedAt: t, isSample };
}

export function defaultSettings(): AppSettings {
  return {
    ...base(),
    id: "app",
    institutionName: "Pangasinan State University",
    officeName: AOP_2028_HEADER.office,
    campuses: [...DEFAULT_CAMPUSES],
    buildings: WC_BUILDINGS.map((b) => b.name),
    aopPreparedBy: AOP_2028_HEADER.preparedBy,
    aopPreparedByTitle: AOP_2028_HEADER.preparedByTitle,
    aopNotedBy: AOP_2028_HEADER.notedBy,
    aopNotedByTitle: AOP_2028_HEADER.notedByTitle,
    reportPreparedBy: "",
    reportPreparedByTitle: "",
    reportApprovedBy: "",
    reportApprovedByTitle: "",
  };
}

/* -------------------- Reference data (from the documents) -------------------- */

export interface ReferenceData {
  app_settings: AppSettings[];
  aop_plans: AopPlan[];
  aop_activities: AopActivity[];
  aop_indicators: AopIndicator[];
  waste_generation_logs: WasteGenerationLog[];
  env_permits: EnvPermit[];
}

export function buildReferenceData(): ReferenceData {
  const plan: AopPlan = {
    ...base(),
    title: AOP_2028_HEADER.title,
    office: AOP_2028_HEADER.office,
    year: AOP_2028_HEADER.year,
    strategicGoal: AOP_2028_HEADER.strategicGoal,
    keyResultArea: AOP_2028_HEADER.keyResultArea,
    preparedBy: AOP_2028_HEADER.preparedBy,
    preparedByTitle: AOP_2028_HEADER.preparedByTitle,
    notedBy: AOP_2028_HEADER.notedBy,
    notedByTitle: AOP_2028_HEADER.notedByTitle,
    source: "AOP for WMPC 2028.docx",
  };
  const activities: AopActivity[] = [];
  const indicators: AopIndicator[] = [];
  for (const a of AOP_2028_ACTIVITIES) {
    const act: AopActivity = {
      ...base(),
      planId: plan.id,
      seq: a.seq,
      sdgGoal: a.sdgGoal,
      objective: a.objective,
      strategy: a.strategy,
      ppa: a.ppa,
      expectedOutcome: a.expectedOutcome,
      responsibleUnits: a.responsibleUnits,
      level: a.level,
      status: "Not Started",
      responsiblePerson: "",
      targetDate: "",
      remarks: "",
    };
    activities.push(act);
    a.indicators.forEach((ind, i) => {
      const sustain = [ind.q1, ind.q2, ind.q3, ind.q4].some((q) => q.trim().toLowerCase() === "sustain");
      indicators.push({
        ...base(),
        activityId: act.id,
        seq: i + 1,
        label: ind.label,
        baseline: ind.baseline,
        q1: ind.q1,
        q2: ind.q2,
        q3: ind.q3,
        q4: ind.q4,
        total: ind.total,
        aggregation: sustain ? "sustain" : "sum",
      });
    });
  }

  const logs: WasteGenerationLog[] = WC_REFERENCE_VALUES.map(([building, classification, month, kg]) => ({
    ...base(),
    year: WC_REFERENCE_ASSUMED_YEAR,
    campus: REFERENCE_CAMPUS,
    building,
    classification,
    month,
    amountKg: kg,
    source: WC_REFERENCE_SOURCE,
    remarks: "Transcribed from the reference workbook. Year not stated in source (assumed). \"None\" recorded as 0 kg.",
  }));

  return {
    app_settings: [defaultSettings()],
    aop_plans: [plan],
    aop_activities: activities,
    aop_indicators: indicators,
    waste_generation_logs: logs,
    env_permits: buildReferencePermits(),
  };
}

export function buildReferencePermits(): EnvPermit[] {
  return REFERENCE_PERMITS.map((p) => ({ ...base(), ...p, isSample: false }));
}

const REFERENCE_PERMIT_SOURCES = REFERENCE_PERMITS.map((p) => p.source);

/* -------------------- Sample data (clearly flagged) -------------------- */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface SampleData {
  profiles: Profile[];
  pco_officers: PcoOfficer[];
  pco_trainings: PcoTraining[];
  compliance_records: ComplianceRecord[];
  incident_reports: IncidentReport[];
  env_facilities: EnvFacility[];
  aop_accomplishments: AopAccomplishment[];
  wacs_studies: WacsStudy[];
  wacs_entries: WacsEntry[];
  waste_generation_logs: WasteGenerationLog[];
  policy_inspections: PolicyInspection[];
  event_waste_plans: EventWastePlan[];
  waste_dispositions: WasteDisposition[];
  monitoring_results: MonitoringResult[];
  /** Activity ids → status to apply for demonstration. */
  activityStatus: Record<string, AopActivity["status"]>;
  documents: { record: Omit<DocumentRecord, "storagePath" | "sizeBytes">; content: string }[];
}

export function buildSampleData(ref: Pick<ReferenceData, "aop_activities" | "aop_indicators"> & { env_permits?: EnvPermit[] }, includeProfiles: boolean): SampleData {
  const S = true;
  const profiles: Profile[] = includeProfiles
    ? DEMO_ACCOUNTS.map((a) => ({ ...base(S), id: a.id, email: a.email, fullName: a.fullName, role: a.role, campus: a.campus, designation: a.designation }))
    : [];

  const officer = (fullName: string, campus: string, extra: Partial<PcoOfficer>): PcoOfficer => ({
    ...base(S),
    fullName,
    campus,
    designation: "Campus Pollution Control Officer",
    campusCategory: "",
    employmentStatus: "Full-time",
    email: "",
    phone: "",
    managingHead: "",
    designationDate: "",
    accreditationNo: "",
    accreditationDate: "",
    basicTrainingDate: "",
    basicTrainingProvider: "",
    qualifications: {},
    competencyRatings: {},
    competencyAssessedOn: "",
    status: "Active",
    remarks: SAMPLE_TAG,
    ...extra,
  });

  const o1 = officer("Sample Officer A (fictitious)", "Lingayen Campus", {
    campusCategory: "B",
    email: "pco.sample.a@example.com",
    managingHead: "Campus Administrative Officer (sample)",
    designationDate: "2024-06-03",
    accreditationNo: "SAMPLE-PCO-0001",
    accreditationDate: "2024-09-16",
    basicTrainingDate: "2024-08-23",
    basicTrainingProvider: "DENR-EMB accredited training institution (sample)",
    qualifications: { q_citizen: true, q_fulltime: true, q_training: true, comp_B_1: true },
    competencyRatings: { core_champion: 4, core_learner: 4, core_community: 5, know_laws: 4, org_rules: 4, org_values: 4, org_policies: 3, org_structure: 4, plan_goals: 4, plan_process: 4, plan_communicate: 3, plan_kpi: 3, skill_comm: 4, skill_computer: 4, skill_problem: 4, skill_coord: 4 },
    competencyAssessedOn: "2026-06-30",
  });
  const o2 = officer("Sample Officer B (fictitious)", "Bayambang Campus", {
    campusCategory: "A",
    email: "pco.sample.b@example.com",
    managingHead: "Campus Administrative Officer (sample)",
    designationDate: "2023-01-09",
    accreditationNo: "SAMPLE-PCO-0002",
    accreditationDate: "2024-02-19",
    basicTrainingDate: "2023-11-17",
    basicTrainingProvider: "DENR-EMB accredited training institution (sample)",
    qualifications: { q_citizen: true, q_fulltime: true, q_training: true, comp_A_2: true },
    competencyRatings: { core_champion: 4, core_learner: 3, core_community: 4, know_laws: 3, skill_comm: 4, skill_computer: 3, skill_problem: 4, skill_coord: 4 },
    competencyAssessedOn: "2026-06-30",
  });
  const o3 = officer("Sample Officer C (fictitious)", "Urdaneta City Campus", {
    campusCategory: "",
    designationDate: "2026-10-05",
    qualifications: { q_citizen: true, q_fulltime: true },
    remarks: SAMPLE_TAG + " Newly designated; basic training not yet completed.",
  });
  const officers = [o1, o2, o3];

  const trainings: PcoTraining[] = [
    { ...base(S), officerId: o1.id, title: "Basic Pollution Control Officers Training (40 hours)", trainingType: "40-hour Basic PCO Training", provider: o1.basicTrainingProvider, dateCompleted: o1.basicTrainingDate, hours: 40, certificateNo: "SAMPLE-CERT-001", remarks: SAMPLE_TAG },
    { ...base(S), officerId: o2.id, title: "Basic Pollution Control Officers Training (40 hours)", trainingType: "40-hour Basic PCO Training", provider: o2.basicTrainingProvider, dateCompleted: o2.basicTrainingDate, hours: 40, certificateNo: "SAMPLE-CERT-002", remarks: SAMPLE_TAG },
    { ...base(S), officerId: o1.id, title: "PCO updates conference (sample)", trainingType: "Conference / Seminar", provider: "Sample provider", dateCompleted: "2026-03-12", hours: 8, certificateNo: "", remarks: SAMPLE_TAG },
  ];

  const compliance: ComplianceRecord[] = [
    { ...base(S), officerId: o1.id, campus: o1.campus, recordType: "Self-Monitoring Report (SMR)", dutyNo: 8, title: "SMR — 3rd Quarter 2026 (sample)", periodCovered: "Jul–Sep 2026", dueDate: "2026-10-15", submittedDate: "2026-10-13", submittedTo: "EMB Region 1", status: "Submitted", remarks: SAMPLE_TAG },
    { ...base(S), officerId: o1.id, campus: o1.campus, recordType: "Self-Monitoring Report (SMR)", dutyNo: 8, title: "SMR — 4th Quarter 2026 (sample)", periodCovered: "Oct–Dec 2026", dueDate: "2027-01-15", submittedDate: "", submittedTo: "EMB Region 1", status: "In Preparation", remarks: SAMPLE_TAG },
    { ...base(S), officerId: o2.id, campus: o2.campus, recordType: "Compliance Monitoring Report (CMR)", dutyNo: 7, title: "CMR — 2nd Semester 2026 (sample)", periodCovered: "Jul–Dec 2026", dueDate: "2027-01-15", submittedDate: "", submittedTo: "EMB Region 1", status: "Pending", remarks: SAMPLE_TAG },
    { ...base(S), officerId: o2.id, campus: o2.campus, recordType: "Hazardous Waste Manifest", dutyNo: 6, title: "HW manifest — expired reagents (sample)", periodCovered: "Nov 2026", dueDate: "2026-11-20", submittedDate: "", submittedTo: "EMB Region 1", status: "Pending", remarks: SAMPLE_TAG },
    { ...base(S), officerId: o1.id, campus: o1.campus, recordType: "Awareness Campaign / Environmental Activity", dutyNo: 17, title: "Waste segregation orientation (sample)", periodCovered: "Aug 2026", dueDate: "2026-08-28", submittedDate: "2026-08-28", submittedTo: "Campus", status: "Submitted", remarks: SAMPLE_TAG },
  ];

  const incidents: IncidentReport[] = [
    {
      ...base(S),
      officerId: o2.id,
      campus: o2.campus,
      incidentType: "Breakdown of pollution source / control facility / monitoring instrument",
      occurredAt: new Date(2026, 9, 7, 9, 30).toISOString(),
      location: "Wastewater treatment facility (sample)",
      causes: "Pump motor failure (sample)",
      description: "Sample incident used to demonstrate the 24-hour reporting check.",
      estimatedAmountReleased: "None (sample)",
      interimMeasures: "Facility isolated; standby pump installed (sample).",
      reportedToEmbAt: new Date(2026, 9, 8, 8, 0).toISOString(),
      status: "Closed",
    },
  ];

  const facilities: EnvFacility[] = [
    { ...base(S), campus: "Lingayen Campus", facilityType: "Solid waste segregation/management facility", name: "Materials Recovery Facility (sample)", location: "Behind Admin Building (sample)", condition: "Operational", lastInspectionDate: "2026-11-04", remarks: SAMPLE_TAG },
    { ...base(S), campus: "Lingayen Campus", facilityType: "Hazardous waste storage area", name: "Temporary hazardous waste area (sample)", location: "Science Lab Building (sample)", condition: "Needs maintenance", lastInspectionDate: "2026-09-18", remarks: SAMPLE_TAG },
    { ...base(S), campus: "Bayambang Campus", facilityType: "Wastewater treatment facility", name: "Wastewater treatment facility (sample)", location: "Sample location", condition: "Operational", lastInspectionDate: "2026-10-09", remarks: SAMPLE_TAG },
  ];

  // Sample accomplishments for a few KPIs (2028 Q1), to demonstrate tracking.
  const accomplishments: AopAccomplishment[] = [];
  const activityStatus: Record<string, AopActivity["status"]> = {};
  const bySeq = (seq: number) => ref.aop_activities.find((a) => a.seq === seq);
  const indsOf = (actId: string) => ref.aop_indicators.filter((i) => i.activityId === actId);
  const plan: [number, number[], AopActivity["status"]][] = [
    [1, [1, 1], "Ongoing"],
    [2, [6], "Ongoing"],
    [5, [9], "Ongoing"],
    [7, [5], "Ongoing"],
  ];
  for (const [seq, values, status] of plan) {
    const act = bySeq(seq);
    if (!act) continue;
    activityStatus[act.id] = status;
    indsOf(act.id).forEach((ind, i) => {
      const v = values[i];
      if (v === undefined) return;
      accomplishments.push({
        ...base(S),
        activityId: act.id,
        indicatorId: ind.id,
        quarter: 1,
        actualValue: v,
        accomplishment: `${SAMPLE_TAG}: illustrative Q1 accomplishment for this KPI.`,
        implementationDate: "2028-03-15",
        remarks: "Sample value — not an actual PSU accomplishment.",
      });
    });
  }

  // Sample WACS 5-day study.
  const rand = rng(20251);
  const study: WacsStudy = {
    ...base(S),
    title: "SAMPLE WACS — Lingayen Campus (demonstration)",
    campus: "Lingayen Campus",
    building: "Admin Building (sample)",
    startDate: "2026-11-09",
    dayDates: ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13"],
    conductedBy: "Sample team",
    status: "Submitted",
    submittedAt: new Date(2026, 10, 14, 16, 0).toISOString(),
    remarks: "Fictitious weights for demonstrating the digital WACS form. Not an official finding.",
  };
  const scale: Record<string, number> = { BIO: 9, REC: 2.2, RPR: 1.6, RFD: 2.4, SPW: 0.25 };
  const entries: WacsEntry[] = WACS_ITEMS.map((item) => {
    const s = scale[item.category] ?? 1;
    const zero = rand() < 0.25;
    return {
      ...base(S),
      studyId: study.id,
      itemCode: item.code,
      days: Array.from({ length: 5 }, () => (zero ? 0 : Math.round(rand() * s * 100) / 100)),
      specify: item.specify && !zero ? "Mixed items (sample)" : "",
    };
  });

  const draft: WacsStudy = {
    ...base(S),
    title: "SAMPLE WACS — Bayambang Campus (draft)",
    campus: "Bayambang Campus",
    building: "Academic Building (sample)",
    startDate: "2026-11-23",
    dayDates: ["2026-11-23", "2026-11-24", "", "", ""],
    conductedBy: "Sample team",
    status: "Draft",
    submittedAt: "",
    remarks: "Incomplete sample record (Days 1–2 only) to demonstrate saving drafts.",
  };
  const draftEntries: WacsEntry[] = WACS_ITEMS.slice(0, 12).map((item) => ({
    ...base(S),
    studyId: draft.id,
    itemCode: item.code,
    days: [Math.round(rand() * 500) / 100, Math.round(rand() * 500) / 100, null, null, null],
    specify: "",
  }));

  // Sample monthly classification log (Lingayen Campus, 2026).
  const monthly: WasteGenerationLog[] = [];
  const buildings = ["Admin Building", "Academic Building", "Science Lab Building"];
  const classScale: Record<string, number> = { Biodegradable: 40, Recyclable: 35, "Residual Waste": 18, "Hazardous Waste": 1.5, "Special Waste": 2 };
  for (let month = 1; month <= 11; month++) {
    for (const b of buildings) {
      for (const c of WC_CLASSIFICATIONS) {
        monthly.push({
          ...base(S),
          year: 2026,
          campus: "Lingayen Campus",
          building: b,
          classification: c.name,
          month,
          amountKg: Math.round(rand() * classScale[c.name] * 10) / 10,
          source: "Sample data",
          remarks: SAMPLE_TAG,
        });
      }
    }
  }

  const waste = bySeq(7);
  const docs: SampleData["documents"] = [
    {
      record: { ...base(S), title: "SMR Q3 2026 — receiving copy (sample)", category: "Self-Monitoring Report (SMR)", description: SAMPLE_TAG, fileName: "sample-smr-q3-2026.txt", mimeType: "text/plain", version: 1, linkedType: "compliance_record", linkedId: compliance[0].id, campus: "Lingayen Campus", uploadedBy: "Demo Pollution Control Officer" },
      content: "SAMPLE FILE — demonstration only. This is not an actual Self-Monitoring Report.",
    },
    {
      record: { ...base(S), title: "WACS field sheet photo log (sample)", category: "WACS / Waste Profiling Data", description: SAMPLE_TAG, fileName: "sample-wacs-fieldnotes.txt", mimeType: "text/plain", version: 1, linkedType: "wacs_study", linkedId: study.id, campus: "Lingayen Campus", uploadedBy: "Demo Authorized Personnel" },
      content: "SAMPLE FILE — demonstration only. Field notes for the sample WACS study.",
    },
    {
      record: { ...base(S), title: "Waste profiling activity evidence (sample)", category: "AOP Accomplishment Evidence", description: SAMPLE_TAG, fileName: "sample-aop-evidence.txt", mimeType: "text/plain", version: 1, linkedType: waste ? "aop_activity" : "", linkedId: waste?.id ?? "", campus: "University (WMPC)", uploadedBy: "Demo Administrator" },
      content: "SAMPLE FILE — demonstration only. Evidence attachment for AOP activity 7.",
    },
  ];

  const complianceSamples = buildComplianceSamples(ref.env_permits ?? []);

  return {
    profiles,
    ...complianceSamples,
    pco_officers: officers,
    pco_trainings: trainings,
    compliance_records: compliance,
    incident_reports: incidents,
    env_facilities: facilities,
    aop_accomplishments: accomplishments,
    wacs_studies: [study, draft],
    wacs_entries: [...entries, ...draftEntries],
    waste_generation_logs: monthly,
    activityStatus,
    documents: docs,
  };
}

/** Sample records for the Environmental Compliance module and the waste disposition log. */
export function buildComplianceSamples(permits: EnvPermit[]) {
  const S = true;
  const rate = (keys: string[], bad: string[], na: string[] = []) =>
    Object.fromEntries(keys.map((k) => [k, na.includes(k) ? "N/A" : bad.includes(k) ? "Non-compliant" : "Compliant"])) as PolicyInspection["ratings"];
  const all = POLICY_CHECKLIST.map((c) => c.key);
  const policy_inspections: PolicyInspection[] = [
    {
      ...base(S),
      campus: "Lingayen Campus",
      unit: "College of Arts and Sciences building (sample)",
      inspectionDate: "2026-10-20",
      inspector: "Demo Pollution Control Officer",
      ratings: rate(all, ["p_plastic", "p_signage"], ["p_oil", "p_event"]),
      findings: "SAMPLE — Styrofoam food containers found in two classrooms; signage missing at the east wing.",
      correctiveActions: "SAMPLE — Reminder issued to canteen concessionaire; signage requested from campus officials.",
      followUpDate: "2026-11-20",
      recommendForRecognition: false,
    },
    {
      ...base(S),
      campus: "Lingayen Campus",
      unit: "Administration building offices (sample)",
      inspectionDate: "2026-11-18",
      inspector: "Demo Pollution Control Officer",
      ratings: rate(all, [], ["p_oil", "p_vendors"]),
      findings: "SAMPLE — All applicable provisions observed.",
      correctiveActions: "",
      followUpDate: "",
      recommendForRecognition: true,
    },
  ];
  const event_waste_plans: EventWastePlan[] = [
    {
      ...base(S),
      eventName: "Campus Sports Fest (sample)",
      organizer: "Federated Student Government (sample)",
      campus: "Lingayen Campus",
      eventDate: "2027-01-22",
      venue: "Oval field (sample)",
      committee: "Sample committee: 3 student officers, 2 utility personnel",
      segregation: "Labeled bins for biodegradable, recyclable, residual and special waste at each station.",
      collectionDisposal: "Waste weighed per category after the event; recyclables to MRF; residual for LGU collection.",
      cleanup: "Post-event clean-up within 2 hours after the closing program.",
      status: "Submitted",
      reviewedBy: "",
      reviewedDate: "",
      postEventCleanupDone: false,
      remarks: SAMPLE_TAG,
    },
  ];
  const disp: [string, WasteDisposition["category"], WasteDisposition["disposition"], number, string][] = [
    ["2026-10-07", "Residual", "Collected by LGU", 84.5, "LGU collection slip (sample)"],
    ["2026-10-07", "Biodegradable", "Composted / processed into fertilizer", 126, ""],
    ["2026-10-15", "Recyclable", "Sold to junk shop", 58.2, "Junk shop receipt (sample)"],
    ["2026-10-28", "Recyclable", "Stored in MRF", 22, ""],
    ["2026-11-04", "Residual", "Collected by LGU", 91, "LGU collection slip (sample)"],
    ["2026-11-04", "Biodegradable", "Composted / processed into fertilizer", 133.5, ""],
    ["2026-11-12", "Special", "Stored in Hazardous Waste Facility", 6.4, "Busted lamps and batteries (sample)"],
    ["2026-11-19", "Recyclable", "Sold to junk shop", 47.8, "Junk shop receipt (sample)"],
  ];
  const waste_dispositions: WasteDisposition[] = disp.map(([d, category, disposition, kg, reference]) => ({
    ...base(S),
    campus: "Lingayen Campus",
    dispositionDate: d,
    category,
    disposition,
    quantityKg: kg,
    reference,
    recordedBy: "Utility personnel (sample)",
    remarks: SAMPLE_TAG,
  }));
  const wwdp = permits.find((p) => p.permitType === "Wastewater Discharge Permit");
  const monitoring_results: MonitoringResult[] = wwdp
    ? [
        {
          ...base(S),
          permitId: wwdp.id,
          campus: wwdp.campus,
          sampleDate: "2026-06-10",
          resultsDate: "2026-06-24",
          laboratory: "DENR-recognized laboratory (sample)",
          values: [
            { parameter: "BOD", value: 18 },
            { parameter: "Fecal Coliform", value: 110 },
            { parameter: "Ammonia", value: 1.2 },
            { parameter: "Nitrate", value: 6.5 },
            { parameter: "Phosphate", value: 0.8 },
            { parameter: "Oil and Grease", value: 2.1 },
            { parameter: "Surfactants", value: 0.9 },
          ],
          incidentId: "",
          remarks: "SAMPLE — fictitious values to demonstrate effluent tracking; not actual laboratory results.",
        },
      ]
    : [];
  return { policy_inspections, event_waste_plans, waste_dispositions, monitoring_results };
}

/** Insert reference data (+ optional sample data) through a repository. */
export async function seedRepository(repo: Repository, opts: { sample: boolean; includeProfiles: boolean; existing?: DataSnapshot }) {
  const ref = buildReferenceData();
  const ex = opts.existing;
  if (!ex || ex.app_settings.length === 0) await repo.insertMany("app_settings", ref.app_settings);
  const hasPlan = ex && ex.aop_plans.some((p) => p.year === 2028 && p.source === "AOP for WMPC 2028.docx");
  let activities = ref.aop_activities;
  let indicators = ref.aop_indicators;
  if (!hasPlan) {
    await repo.insertMany("aop_plans", ref.aop_plans);
    await repo.insertMany("aop_activities", ref.aop_activities);
    await repo.insertMany("aop_indicators", ref.aop_indicators);
  } else if (ex) {
    activities = ex.aop_activities;
    indicators = ex.aop_indicators;
  }
  const hasRefLogs = ex && ex.waste_generation_logs.some((l) => l.source === WC_REFERENCE_SOURCE);
  if (!hasRefLogs) await repo.insertMany("waste_generation_logs", ref.waste_generation_logs);
  let permits = ref.env_permits;
  const existingPermits = ex ? ex.env_permits.filter((p) => REFERENCE_PERMIT_SOURCES.includes(p.source)) : [];
  if (existingPermits.length) permits = existingPermits;
  else await repo.insertMany("env_permits", ref.env_permits);

  if (!opts.sample) return;
  const s = buildSampleData({ aop_activities: activities, aop_indicators: indicators, env_permits: permits }, opts.includeProfiles);
  if (s.profiles.length) await repo.insertMany("profiles", s.profiles);
  await repo.insertMany("pco_officers", s.pco_officers);
  await repo.insertMany("pco_trainings", s.pco_trainings);
  await repo.insertMany("compliance_records", s.compliance_records);
  await repo.insertMany("incident_reports", s.incident_reports);
  await repo.insertMany("env_facilities", s.env_facilities);
  await repo.insertMany("aop_accomplishments", s.aop_accomplishments);
  await repo.insertMany("wacs_studies", s.wacs_studies);
  await repo.insertMany("wacs_entries", s.wacs_entries);
  await repo.insertMany("waste_generation_logs", s.waste_generation_logs);
  await repo.insertMany("policy_inspections", s.policy_inspections);
  await repo.insertMany("event_waste_plans", s.event_waste_plans);
  await repo.insertMany("waste_dispositions", s.waste_dispositions);
  await repo.insertMany("monitoring_results", s.monitoring_results);
  for (const [id, status] of Object.entries(s.activityStatus)) {
    await repo.update("aop_activities", id, { status, remarks: "Status set by sample data (demonstration)." });
  }
  for (const d of s.documents) {
    const blob = new Blob([d.content], { type: d.record.mimeType });
    const storagePath = await repo.uploadFile(blob, d.record.fileName);
    await repo.insert("documents", { ...d.record, storagePath, sizeBytes: blob.size });
  }
}

/** Remove every record flagged isSample, and reset activity statuses that sample data set. */
export async function removeSampleData(repo: Repository, snap: DataSnapshot) {
  const order = [
    "documents", "aop_accomplishments", "wacs_entries", "wacs_studies", "waste_generation_logs",
    "monitoring_results", "policy_inspections", "event_waste_plans", "waste_dispositions",
    "pco_trainings", "compliance_records", "incident_reports", "env_facilities", "pco_officers",
  ] as const;
  for (const e of order) {
    const rows = snap[e] as { id: string; isSample?: boolean; storagePath?: string }[];
    const sample = rows.filter((r) => r.isSample);
    if (e === "documents") {
      for (const d of sample) if (d.storagePath) await repo.deleteFile(d.storagePath).catch(() => undefined);
    }
    await repo.removeMany(e, sample.map((r) => r.id));
  }
  for (const a of snap.aop_activities) {
    if (a.remarks === "Status set by sample data (demonstration).") {
      const real = snap.aop_accomplishments.some((x) => x.activityId === a.id && !x.isSample);
      if (!real) await repo.update("aop_activities", a.id, { status: "Not Started", remarks: "" });
    }
  }
}

/**
 * Upgrade data saved by an earlier version: add reference records that are missing
 * (EMB permits), rename the PSU-GLH campus label, and — in Demonstration Mode only —
 * add sample records for the newer modules. Returns true when anything changed.
 */
export async function ensureReferenceData(repo: Repository, snap: DataSnapshot): Promise<boolean> {
  if (!snap.app_settings.length) return false;
  let changed = false;
  const settings = snap.app_settings[0];
  if (settings.campuses.includes("PSU-GLH") || !settings.campuses.includes(GLH_CAMPUS)) {
    const campuses = settings.campuses.filter((c) => c !== "PSU-GLH");
    if (!campuses.includes(GLH_CAMPUS)) campuses.push(GLH_CAMPUS);
    await repo.update("app_settings", settings.id, { campuses });
    changed = true;
  }
  let permits = snap.env_permits.filter((p) => REFERENCE_PERMIT_SOURCES.includes(p.source));
  if (!permits.length) {
    permits = buildReferencePermits();
    await repo.insertMany("env_permits", permits);
    changed = true;
  }
  const hasOtherSamples = snap.wacs_studies.some((x) => x.isSample) || snap.pco_officers.some((x) => x.isSample);
  const hasNewSamples = snap.policy_inspections.length + snap.waste_dispositions.length + snap.event_waste_plans.length > 0;
  if (repo.mode === "demo" && hasOtherSamples && !hasNewSamples) {
    const c = buildComplianceSamples(permits);
    await repo.insertMany("policy_inspections", c.policy_inspections);
    await repo.insertMany("event_waste_plans", c.event_waste_plans);
    await repo.insertMany("waste_dispositions", c.waste_dispositions);
    await repo.insertMany("monitoring_results", c.monitoring_results);
    changed = true;
  }
  return changed;
}
