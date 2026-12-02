/**
 * Environmental permits and registrations transcribed from the EMB Region 1 documents:
 *  - HWG-registration-certificate.pdf (Hazardous Waste Generator Registration, DAO 2013-22 / RA 6969)
 *  - PTO-certificate.pdf (Permit to Operate, Air Pollution Source and Control Installations, RA 8749)
 *  - wwdp-permit.pdf (Wastewater Discharge Permit, RA 9275)
 * Text of conditions is kept as written. These are actual PSU records (not sample data).
 */
import type { EnvPermit, PermitType } from "@/lib/types";

export const GLH_ESTABLISHMENT = "PANGASINAN STATE UNIVERSITY GOLDEN LION TRAINING CENTER AND BUSINESS HOTEL";
export const GLH_ADDRESS = "Pangasinan State University, Alvear St., 2401 Lingayen, Pangasinan, Poblacion, Lingayen (Capital), Pangasinan";
/** Campus label used for PSU-GLH (named "PSU-GLH" in the AOP; full name from the permits). */
export const GLH_CAMPUS = "PSU-GLH (Golden Lion Training Center and Business Hotel)";
export const EMB_R1 = "DENR Environmental Management Bureau, Region 1 (San Fernando, La Union)";

export const PERMIT_TYPES: { type: PermitType; law: string; duty: number }[] = [
  { type: "Hazardous Waste Generator Registration", law: "RA 6969; DAO 2013-22", duty: 6 },
  { type: "Permit to Operate (Air Pollution Source and Control Installations)", law: "RA 8749, Part IV Rule XIX", duty: 4 },
  { type: "Wastewater Discharge Permit", law: "RA 9275, Sec. 14 Art. 2", duty: 4 },
  { type: "Environmental Compliance Certificate", law: "PD 1586", duty: 7 },
  { type: "Other permit / registration", law: "", duty: 4 },
];

/** Quarterly SMR schedule printed on the PTO and the Wastewater Discharge Permit. */
export const SMR_SCHEDULE = [
  { quarter: 1, coverage: "January–March", submission: "1–15 April", dueMonth: 4, dueDay: 15, yearOffset: 0 },
  { quarter: 2, coverage: "April–June", submission: "1–15 July", dueMonth: 7, dueDay: 15, yearOffset: 0 },
  { quarter: 3, coverage: "July–September", submission: "1–15 October", dueMonth: 10, dueDay: 15, yearOffset: 0 },
  { quarter: 4, coverage: "October–December", submission: "1–15 January", dueMonth: 1, dueDay: 15, yearOffset: 1 },
] as const;

type PermitSeed = Omit<EnvPermit, "id" | "createdAt" | "updatedAt">;

export const REFERENCE_PERMITS: PermitSeed[] = [
  {
    permitType: "Hazardous Waste Generator Registration",
    permitNo: "OL-G-R1-55-061662",
    establishment: GLH_ESTABLISHMENT,
    facilityAddress: GLH_ADDRESS,
    campus: GLH_CAMPUS,
    issuingOffice: EMB_R1,
    legalBasis: "Chapter 3 of DENR Administrative Order (DAO) No. 2013-22, the Implementing Rules and Regulations of Republic Act (RA) 6969",
    applicationType: "New",
    dateIssued: "2025-01-31",
    expiryDate: "",
    signatory: "ENGR. NICANOR C. ESTEBAN, OIC Regional Director and concurrent Chief, Clearance and Permitting Division",
    conditions: [
      "The above-named HW Generator shall comply with all the requirements of R.A 6969 and its Implementing Rules and Regulations particularly DAO 2013-22: Revised Procedures and Standards for the Management of Hazardous Wastes (Revising DAO 2004-36).",
      "Submission of the online Self-Monitoring Report (SMR) shall be made within fifteen (15) days after the end of every reporting period.",
      "Please refer to this assigned registration number for every transaction related to the online Hazardous Waste Management System.",
      "Non-compliance to the above stipulations shall be subjected to the penalty provisions as provided under Section 41 of DAO 1992-29 and Chapter 11 of DAO 2013-22.",
    ],
    smrQuarterly: false,
    wasteClasses: [
      { wasteClass: "Waste electrical and electronic equipment (WEEE)", wasteNumber: "M506" },
      { wasteClass: "Grease wastes", wasteNumber: "H802" },
      { wasteClass: "Vegetable oil including sludge", wasteNumber: "I102" },
      { wasteClass: "Used industrial oil including sludge", wasteNumber: "I101" },
      { wasteClass: "Oil-contaminated Materials", wasteNumber: "I104" },
      { wasteClass: "Lead compounds", wasteNumber: "D406" },
      { wasteClass: "Arsenic and its compounds", wasteNumber: "D402" },
      { wasteClass: "Containers previously containing toxic chemical substances", wasteNumber: "J201" },
    ],
    equipment: [],
    effluentLimits: [],
    dischargeLimit: "",
    receivingBody: "",
    fees: [],
    source: "HWG-registration-certificate.pdf",
    remarks: "No expiry date is stated on the certificate. The SMR reporting period is not specified on the certificate.",
    isSample: false,
  },
  {
    permitType: "Permit to Operate (Air Pollution Source and Control Installations)",
    permitNo: "PTO-OL-R01-2024-07094",
    establishment: GLH_ESTABLISHMENT,
    facilityAddress: GLH_ADDRESS,
    campus: GLH_CAMPUS,
    issuingOffice: EMB_R1,
    legalBasis: "Part IV, Rule XIX of the Rules and Regulations of R.A. 8749",
    applicationType: "New",
    dateIssued: "2024-08-05",
    expiryDate: "2029-08-05",
    signatory: "",
    conditions: [
      "This Permit is issued for the permittee to operate Air Pollution Source Installation/Equipment (APSI/APSE) as enumerated in the Annex.",
      "The permittee shall not make or allow any alterations or modifications to operations, activities, installations, processes, plant or equipment at the establishment that might substantially change the nature or quantity of the associated emissions without obtaining the approval of the Bureau, including the obtaining of any necessary Permit to Operate.",
      "Application for renewal of this Permit shall be filed on or before the expiry date.",
      "This Permit shall be posted in a conspicuous location of the premises and shall be adequately framed or otherwise protected against damage.",
      "The permittee shall ensure that the emissions from the permitted installations or processes comply with the National Emission Standards for Source Specific Air Pollutants as specified in Rule XXV of the IRRs of RA 8749.",
      "The permittee shall at all times have an accredited or appointed/designated Pollution Control Officer (PCO) pursuant to DAO 2014-02.",
      "Submit Self-Monitoring Reports (SMR) based on the following schedule: First quarter (January-March) 1-15 April; Second (April-June) 1-15 July; Third (July-September) 1-15 October; Fourth (October-December) 1-15 January.",
      "The permit holder shall allow entry of authorized EMB technical personnel to conduct inspection/investigation of subject establishment or facility and compliance monitoring within your premises.",
    ],
    smrQuarterly: true,
    wasteClasses: [],
    equipment: [{ id: "471321", apsi: "Diesel Generating Set", capacity: "473.0 kW", brand: "Cummins", fuel: "Diesel", apcd: "---" }],
    effluentLimits: [],
    dischargeLimit: "",
    receivingBody: "",
    fees: [
      { item: "Filing Fee", amount: "Php 600.00", orNo: "226-07162024-655993", date: "2024-07-16" },
      { item: "Permit Fee", amount: "Php 2500.00", orNo: "226-07162024-655993", date: "2024-07-16" },
      { item: "PD1856", amount: "Php 10.00", orNo: "226-07162024-655993", date: "2024-07-16" },
      { item: "Documentary Stamp Tax", amount: "Php 30.00", orNo: "226-07162024-655993", date: "2024-07-16" },
    ],
    source: "PTO-certificate.pdf",
    remarks: "Annex category: Fuel Burning.",
    isSample: false,
  },
  {
    permitType: "Wastewater Discharge Permit",
    permitNo: "DP-R01-24-12363",
    establishment: GLH_ESTABLISHMENT,
    facilityAddress: GLH_ADDRESS,
    campus: GLH_CAMPUS,
    issuingOffice: EMB_R1,
    legalBasis: 'Section 14, Article 2, of the RA 9275 otherwise known as the "Philippine Clean Water Act of 2004"',
    applicationType: "New",
    dateIssued: "2024-12-10",
    expiryDate: "2029-12-10",
    signatory: "",
    conditions: [
      "This permit holder shall discharge wastewater generated from the operation of PSU Golden Lion Hotel to Septic Tank for Treatment; effluent not to exceed a Discharge Flow Rate of 1.535 cubic meters per day.",
      "Nearest receiving body of water: Lingayen Gulf, and effluent shall conform to Class SB Water Standards. Significant effluent quality parameters for analysis by DENR recognized environmental laboratory shall include the parameters listed (reference: DAO 2016-08 & DAO 2021-19; PSIC Code - 55).",
      "Submit Self-Monitoring (SMR) based on the following schedule: First (Jan-Mar) 1-15 Apr.; Second (Apr-Jun.) 1-15 Jul.; Third (Jul-Sep.) 1-15 Oct.; Fourth (Oct-Dec.) 1-15 Jan.",
      "Install monitoring equipment i.e. water meter, etc., for the determination of water consumption and effluent discharge.",
      "Provide accessible sampling port at the effluent side of your Wastewater Treatment Facility within 30 days upon receipt of this permit.",
      "The permit holder shall allow entry of authorized EMB technical personnel to conduct inspection/investigation of subject establishment or facility and compliance monitoring within your premises.",
      "This permit shall be adequately framed and posted at a conspicuous place at the plant/establishment.",
      "Conduct wastewater sampling annually per source and submit analyses of effluent for parameters tabulated in Condition No. 2. Further, generated domestic wastewater shall be regularly desludged by an accredited desludger of the DOH. A certificate of treatment or receipt from the desludger must be secured for the approval of Discharge Permit. Date of desludging shall not be greater than one (1) year from the date of submission at EMB-1.",
      "The permit holder shall appoint/designate a Pollution Control Officer (PCO) and shall secure accreditation pursuant to Section 8 of DENR Administrative Order No. 2 Series of 2014, the Revised Guidelines for Pollution Control Officer Accreditation.",
      "Application for renewal of this Permit shall be filed on or before its expiry date.",
    ],
    smrQuarterly: true,
    wasteClasses: [],
    equipment: [],
    effluentLimits: [
      { parameter: "BOD", standard: "30 mg/L" },
      { parameter: "Fecal Coliform", standard: "200 MPN/100mL" },
      { parameter: "Ammonia", standard: "3 mg/L" },
      { parameter: "Nitrate", standard: "20 mg/L" },
      { parameter: "Phosphate", standard: "2 mg/L" },
      { parameter: "Oil and Grease", standard: "5 mg/L" },
      { parameter: "Surfactants", standard: "3 mg/L" },
    ],
    dischargeLimit: "1.535 cubic meters per day",
    receivingBody: "Lingayen Gulf (Class SB Water Standards)",
    fees: [
      { item: "Permit Fee", amount: "Php 10000.00", orNo: "226-12042024-811497", date: "2024-12-04" },
      { item: "Water Discharge Fee", amount: "Php 420.21", orNo: "226-12042024-811497", date: "2024-12-04" },
      { item: "Filing Fee", amount: "Php 55.00", orNo: "226-12052024-817515", date: "2024-12-05" },
      { item: "PD1856", amount: "Php 10.00", orNo: "226-12052024-817515", date: "2024-12-05" },
      { item: "Documentary Stamp Tax", amount: "Php 30.00", orNo: "226-12052024-817515", date: "2024-12-05" },
    ],
    source: "wwdp-permit.pdf",
    remarks:
      "Valid up to Dec 10, 2029 unless revoked or suspended. Non-compliance: penalty of P10,000–P200,000 per violation (RA 9275). Permittee: Pangasinan State University (TIN 000-633-955-019).",
    isSample: false,
  },
];

/** Parse "30 mg/L" → { value: 30, unit: "mg/L" }. */
export function parseStandard(s: string): { value: number | null; unit: string } {
  const m = /^\s*([\d.]+)\s*(.*)$/.exec(s);
  return m ? { value: Number(m[1]), unit: m[2].trim() } : { value: null, unit: s };
}
