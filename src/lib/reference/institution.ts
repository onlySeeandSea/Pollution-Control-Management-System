import { GLH_CAMPUS } from "./permits";

/**
 * Institutional lists used as editable defaults (Settings → Lists).
 * The AOP refers to "9 campuses and the PSU-GLH" without naming them; the
 * campus names below are PSU's campuses and are editable in Settings.
 * PSU-GLH = PSU Golden Lion Training Center and Business Hotel (name from the EMB permits).
 */
export const DEFAULT_CAMPUSES = [
  "University (WMPC)",
  "Alaminos City Campus",
  "Asingan Campus",
  "Bayambang Campus",
  "Binmaley Campus",
  "Infanta Campus",
  "Lingayen Campus",
  "San Carlos City Campus",
  "Santa Maria Campus",
  "Urdaneta City Campus",
  GLH_CAMPUS,
];

/** Document categories, each traceable to the JD, AOP or WACS form. */
export const DOCUMENT_CATEGORIES: { name: string; basis: string }[] = [
  { name: "Compliance Monitoring Report (CMR)", basis: "JD duties 7, 11" },
  { name: "Self-Monitoring Report (SMR)", basis: "JD duties 8–11, 14" },
  { name: "Incident / Exceedance Report", basis: "JD duties 12–13" },
  { name: "Permit / Registration", basis: "JD duty 4" },
  { name: "Hazardous Waste Generator Registration", basis: "RA 6969 / DAO 2013-22; HWG certificate" },
  { name: "Permit to Operate (Air)", basis: "RA 8749; PTO certificate" },
  { name: "Wastewater Discharge Permit", basis: "RA 9275; discharge permit" },
  { name: "Laboratory Analysis / Effluent Results", basis: "Discharge permit condition 8; JD duties 9, 13" },
  { name: "Desludging Certificate / Receipt", basis: "Discharge permit condition 8" },
  { name: "Waste Policy / Memorandum", basis: "Policy on Waste Management and Pollution Control; MO 60 s. 2024" },
  { name: "Event Waste Management Plan", basis: "Policy II.4" },
  { name: "Policy Monitoring / Inspection Report", basis: "Policy IV.1" },
  { name: "Certificate of Appreciation", basis: "Policy IV.2" },
  { name: "Waste Disposition Receipt (junk shop, hauler)", basis: "Policy II.7" },
  { name: "Utility Personnel Logbook", basis: "Process Manual (Waste Disposal) §4 — retain 10 years, shredding" },
  { name: "Monthly / Quarterly Waste Report", basis: "Process Manual (Waste Disposal) §4 — retain 10 years, shredding; Policy II.7" },
  { name: "Hazardous Waste Manifest / Permit to Transport", basis: "JD duty 6" },
  { name: "Certificate of Treatment (COT)", basis: "JD duty 6" },
  { name: "PCL Compliance Certificate", basis: "JD duty 10" },
  { name: "ECC / EMMP / Environmental Management Plan", basis: "JD duties 3, 7" },
  { name: "Contingency Plan", basis: "JD duty 3" },
  { name: "Campus Policy / Regulation", basis: "JD duty 2" },
  { name: "PCO Training Certificate", basis: "JD training; AOP activities 2–3" },
  { name: "PCO Accreditation", basis: "JD training; AOP activity 4" },
  { name: "Water Quality Analysis Result", basis: "AOP activity 5" },
  { name: "MOA with LGU", basis: "AOP activity 6" },
  { name: "WACS / Waste Profiling Data", basis: "WACS form; AOP activity 7" },
  { name: "Hazardous Waste Inventory", basis: "AOP activity 8" },
  { name: "Facility Documentation (MRF, Compost, HW Area)", basis: "AOP activities 8–10; JD duty 5" },
  { name: "Meeting / Conference Attendance", basis: "AOP activity 1; JD duty 15" },
  { name: "AOP Accomplishment Evidence", basis: "AOP" },
  { name: "Other", basis: "—" },
];

export const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPEG image",
  "image/png": "PNG image",
  "image/webp": "WebP image",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word (.docx)",
  "application/msword": "Word (.doc)",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "Excel (.xlsx)",
  "application/vnd.ms-excel": "Excel (.xls)",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PowerPoint (.pptx)",
  "text/csv": "CSV",
  "text/plain": "Text",
};
export const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "webp", "docx", "doc", "xlsx", "xls", "pptx", "csv", "txt"];
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
