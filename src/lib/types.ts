export type Role = "admin" | "pco" | "personnel" | "viewer";

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** True for demonstration records. Never treat these as PSU records. */
  isSample?: boolean;
}

export interface Profile extends BaseRecord {
  email: string;
  fullName: string;
  role: Role;
  campus: string;
  designation: string;
}

export interface AppSettings extends BaseRecord {
  /** Single row; id = "app". */
  institutionName: string;
  officeName: string;
  campuses: string[];
  buildings: string[];
  aopPreparedBy: string;
  aopPreparedByTitle: string;
  aopNotedBy: string;
  aopNotedByTitle: string;
  reportPreparedBy: string;
  reportPreparedByTitle: string;
  reportApprovedBy: string;
  reportApprovedByTitle: string;
}

/* ---------------- Pollution Control Officer ---------------- */

export type CampusCategory = "A" | "B" | "";

export interface PcoOfficer extends BaseRecord {
  fullName: string;
  campus: string;
  designation: string;
  campusCategory: CampusCategory;
  employmentStatus: "Full-time" | "Part-time" | "";
  email: string;
  phone: string;
  managingHead: string;
  designationDate: string;
  accreditationNo: string;
  accreditationDate: string;
  basicTrainingDate: string;
  basicTrainingProvider: string;
  /** Qualification checklist keyed by JD_BASIC_QUALIFICATIONS keys and "comp_A_0" etc. */
  qualifications: Record<string, boolean>;
  /** Competency ratings 1–5 keyed by JD_COMPETENCIES keys. */
  competencyRatings: Record<string, number>;
  competencyAssessedOn: string;
  status: "Active" | "Inactive";
  remarks: string;
}

export interface PcoTraining extends BaseRecord {
  officerId: string;
  title: string;
  trainingType: "40-hour Basic PCO Training" | "8-hour Managing Head Training" | "PCO Refresher / Update" | "Conference / Seminar" | "Other";
  provider: string;
  dateCompleted: string;
  hours: number | null;
  certificateNo: string;
  remarks: string;
}

export type ComplianceStatus = "Pending" | "In Preparation" | "Submitted";

export interface ComplianceRecord extends BaseRecord {
  officerId: string;
  campus: string;
  recordType: string;
  dutyNo: number;
  title: string;
  periodCovered: string;
  dueDate: string;
  submittedDate: string;
  submittedTo: string;
  status: ComplianceStatus;
  remarks: string;
}

export interface IncidentReport extends BaseRecord {
  officerId: string;
  campus: string;
  incidentType: string;
  /** Date/time of the incident, or of securing results for exceedances (ISO local datetime). */
  occurredAt: string;
  location: string;
  causes: string;
  description: string;
  estimatedAmountReleased: string;
  interimMeasures: string;
  reportedToEmbAt: string;
  status: "Open" | "Reported" | "Closed";
}

export interface EnvFacility extends BaseRecord {
  campus: string;
  facilityType: string;
  name: string;
  location: string;
  condition: "Operational" | "Needs maintenance" | "Not operational" | "Under construction" | "Planned";
  lastInspectionDate: string;
  remarks: string;
}

/* ---------------- Annual Operational Plan ---------------- */

export type AopStatus = "Not Started" | "Ongoing" | "Completed" | "Delayed";

export interface AopPlan extends BaseRecord {
  title: string;
  office: string;
  year: number;
  strategicGoal: string;
  keyResultArea: string;
  preparedBy: string;
  preparedByTitle: string;
  notedBy: string;
  notedByTitle: string;
  source: string;
}

export interface AopActivity extends BaseRecord {
  planId: string;
  seq: number;
  sdgGoal: string;
  objective: string;
  strategy: string;
  ppa: string;
  expectedOutcome: string;
  responsibleUnits: string;
  level: "UNIVERSITY" | "CAMPUS";
  status: AopStatus;
  responsiblePerson: string;
  targetDate: string;
  remarks: string;
}

export type IndicatorAggregation = "sum" | "sustain";

export interface AopIndicator extends BaseRecord {
  activityId: string;
  seq: number;
  label: string;
  baseline: string;
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  total: string;
  aggregation: IndicatorAggregation;
}

export interface AopAccomplishment extends BaseRecord {
  activityId: string;
  indicatorId: string;
  quarter: 1 | 2 | 3 | 4;
  actualValue: number;
  accomplishment: string;
  implementationDate: string;
  remarks: string;
}

/* ---------------- WACS ---------------- */

export type WacsStatus = "Draft" | "Submitted";

export interface WacsStudy extends BaseRecord {
  title: string;
  campus: string;
  /** "Building" column of the WACS sheet (location of sampling). */
  building: string;
  startDate: string;
  dayDates: string[];
  conductedBy: string;
  status: WacsStatus;
  submittedAt: string;
  remarks: string;
}

export interface WacsEntry extends BaseRecord {
  studyId: string;
  itemCode: string;
  /** Five daily weights in kg; null = not recorded. */
  days: (number | null)[];
  specify: string;
}

export interface WasteGenerationLog extends BaseRecord {
  year: number;
  campus: string;
  building: string;
  classification: string;
  month: number;
  amountKg: number | null;
  source: string;
  remarks: string;
}

/* ---------------- Environmental compliance (permits & policy) ---------------- */

export type PermitType =
  | "Hazardous Waste Generator Registration"
  | "Permit to Operate (Air Pollution Source and Control Installations)"
  | "Wastewater Discharge Permit"
  | "Environmental Compliance Certificate"
  | "Other permit / registration";

export interface PermitWasteClass {
  wasteClass: string;
  wasteNumber: string;
}

export interface PermitEquipment {
  id: string;
  apsi: string;
  capacity: string;
  brand: string;
  fuel: string;
  apcd: string;
}

export interface EffluentLimit {
  parameter: string;
  standard: string;
}

export interface PermitFee {
  item: string;
  amount: string;
  orNo: string;
  date: string;
}

export interface EnvPermit extends BaseRecord {
  permitType: PermitType;
  permitNo: string;
  establishment: string;
  facilityAddress: string;
  campus: string;
  issuingOffice: string;
  legalBasis: string;
  applicationType: "New" | "Renewal" | "";
  dateIssued: string;
  /** Blank = no expiry stated on the document. */
  expiryDate: string;
  signatory: string;
  /** Conditions numbered as on the document. */
  conditions: string[];
  /** Quarterly SMR schedule stated on the document. */
  smrQuarterly: boolean;
  wasteClasses: PermitWasteClass[];
  equipment: PermitEquipment[];
  effluentLimits: EffluentLimit[];
  dischargeLimit: string;
  receivingBody: string;
  fees: PermitFee[];
  source: string;
  remarks: string;
}

export interface ResultValue {
  parameter: string;
  value: number | null;
}

export interface MonitoringResult extends BaseRecord {
  permitId: string;
  campus: string;
  sampleDate: string;
  /** Date the laboratory results were secured — starts the 24-hour clock for exceedances (JD duty 13). */
  resultsDate: string;
  laboratory: string;
  values: ResultValue[];
  incidentId: string;
  remarks: string;
}

export type InspectionRating = "Compliant" | "Non-compliant" | "N/A";

export interface PolicyInspection extends BaseRecord {
  campus: string;
  unit: string;
  inspectionDate: string;
  inspector: string;
  ratings: Record<string, InspectionRating>;
  findings: string;
  correctiveActions: string;
  followUpDate: string;
  recommendForRecognition: boolean;
}

export type EventPlanStatus = "Submitted" | "Noted" | "Approved" | "Returned for revision";

export interface EventWastePlan extends BaseRecord {
  eventName: string;
  organizer: string;
  campus: string;
  eventDate: string;
  venue: string;
  committee: string;
  segregation: string;
  collectionDisposal: string;
  cleanup: string;
  status: EventPlanStatus;
  reviewedBy: string;
  reviewedDate: string;
  postEventCleanupDone: boolean;
  remarks: string;
}

export type DispositionType =
  | "Collected by LGU"
  | "Sold to junk shop"
  | "Composted / processed into fertilizer"
  | "Recycled"
  | "Stored in MRF"
  | "Stored in Hazardous Waste Facility"
  | "Transported by accredited HW transporter";

export interface WasteDisposition extends BaseRecord {
  campus: string;
  dispositionDate: string;
  category: "Residual" | "Biodegradable" | "Recyclable" | "Special";
  disposition: DispositionType;
  quantityKg: number;
  reference: string;
  recordedBy: string;
  remarks: string;
}

/* ---------------- Documents & audit ---------------- */

export type LinkedType = "" | "aop_activity" | "wacs_study" | "pco_officer" | "compliance_record" | "incident_report" | "env_permit" | "event_waste_plan" | "policy_inspection";

export interface DocumentRecord extends BaseRecord {
  title: string;
  category: string;
  description: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  version: number;
  linkedType: LinkedType;
  linkedId: string;
  campus: string;
  uploadedBy: string;
}

export interface AuditLog extends BaseRecord {
  actor: string;
  action: "create" | "update" | "delete" | "upload" | "replace" | "import" | "export" | "reset";
  entity: string;
  entityId: string;
  summary: string;
}

export interface EntityMap {
  profiles: Profile;
  app_settings: AppSettings;
  pco_officers: PcoOfficer;
  pco_trainings: PcoTraining;
  compliance_records: ComplianceRecord;
  incident_reports: IncidentReport;
  env_facilities: EnvFacility;
  aop_plans: AopPlan;
  aop_activities: AopActivity;
  aop_indicators: AopIndicator;
  aop_accomplishments: AopAccomplishment;
  wacs_studies: WacsStudy;
  wacs_entries: WacsEntry;
  waste_generation_logs: WasteGenerationLog;
  env_permits: EnvPermit;
  monitoring_results: MonitoringResult;
  policy_inspections: PolicyInspection;
  event_waste_plans: EventWastePlan;
  waste_dispositions: WasteDisposition;
  documents: DocumentRecord;
  audit_logs: AuditLog;
}

export type EntityName = keyof EntityMap;

export const ENTITY_NAMES: EntityName[] = [
  "profiles",
  "app_settings",
  "pco_officers",
  "pco_trainings",
  "compliance_records",
  "incident_reports",
  "env_facilities",
  "aop_plans",
  "aop_activities",
  "aop_indicators",
  "aop_accomplishments",
  "wacs_studies",
  "wacs_entries",
  "waste_generation_logs",
  "env_permits",
  "monitoring_results",
  "policy_inspections",
  "event_waste_plans",
  "waste_dispositions",
  "documents",
  "audit_logs",
];

export type NewRecord<T extends BaseRecord> = Omit<T, "id" | "createdAt" | "updatedAt"> & { id?: string };
