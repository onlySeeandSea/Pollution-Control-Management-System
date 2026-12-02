/**
 * Content extracted verbatim from "AOP for WMPC 2028.docx".
 * Quarterly targets are kept as text ("sustain" is a value in the source).
 */

export const AOP_2028_HEADER = {
  title: "2028 Annual Operational Plan",
  office: "Waste Management and Pollution Control Office",
  officeShort: "WMPC",
  year: 2028,
  institution: "Pangasinan State University",
  location: "Lingayen, Pangasinan",
  strategicGoal: "SG3: Effective and Efficient Governance and Financial Management",
  keyResultArea: "KRA 3.4.2 Pollution Source and Control Management",
  preparedBy: "LINA T. CANCINO, PhD",
  preparedByTitle: "Head, Waste Management and PCO",
  notedBy: "CLARO S. SIDSON, JR. EdD",
  notedByTitle: "Director, General Services",
};

export interface AopIndicatorSeed {
  label: string;
  baseline: string;
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  total: string;
}

export interface AopActivitySeed {
  seq: number;
  sdgGoal: string;
  objective: string;
  strategy: string;
  ppa: string;
  expectedOutcome: string;
  responsibleUnits: string;
  level: "UNIVERSITY" | "CAMPUS";
  indicators: AopIndicatorSeed[];
}

export const AOP_2028_ACTIVITIES: AopActivitySeed[] = [
  {
    seq: 1,
    sdgGoal: "",
    objective:
      "Attendance and collaboration in the meetings organized by DENR-EMB Region 1 regarding their programs on Air Quality Monitoring and Water Quality Monitoring, fostering knowledge exchange, strengthening partnerships, and supporting compliance with environmental standards and best practices",
    strategy: "Maintain open and continuous communication with DENR-EMB Region 1 and relevant stakeholders",
    ppa: "Attend scheduled meetings and be engaged; Establish and maintain connections with DENR-EMB officials, LGUs, and other stakeholders",
    expectedOutcome:
      "Fostering knowledge exchange, strengthening partnerships or maintaining connections with DENR-EMB officials, LGUs, and other stakeholders, and supporting compliance with environmental standards and best practices",
    responsibleUnits: "WMPC",
    level: "UNIVERSITY",
    indicators: [
      { label: "Number of meetings attended in relation to (A) Air Quality Monitoring", baseline: "4", q1: "1", q2: "1", q3: "1", q4: "1", total: "4" },
      { label: "Number of meetings attended in relation to (B) Water Quality Monitoring", baseline: "4", q1: "1", q2: "1", q3: "1", q4: "1", total: "4" },
    ],
  },
  {
    seq: 2,
    sdgGoal: "",
    objective:
      "Attendance of the newly designated PCOs (if any) to the Mandatory 40-hour Basic Training of PCO in Environmental Management,",
    strategy:
      "Facilitate the Mandatory 40-hour Basic Training for PCOs and coordinate with DENR-EMB accredited agencies for the schedule of Basic Training for the newly designated PCOs",
    ppa: "Coordination with DENR-EMB accredited agencies for the schedule of Basic Training for PCO",
    expectedOutcome: "All the designated PCOs for 9 campuses and the PCO of PSU-GLH have completed /attended the training",
    responsibleUnits: "WMPC, PCOs. OP and Accounting and Finance",
    level: "CAMPUS",
    indicators: [
      {
        label: "Number of PCOs who attended and completed the whole course of the training",
        baseline: "15 (The PCOs who had already undergone the required training were reassigned to other designations).",
        q1: "10", q2: "", q3: "", q4: "", total: "10",
      },
    ],
  },
  {
    seq: 3,
    sdgGoal: "",
    objective:
      "Attendance of newly appointed /hired (if any) Managing Heads to the Mandatory 8-hour Basic Training for MH on Environmental Management",
    strategy:
      "Facilitate the Mandatory 8-hour Training for MH and Coordination with DENR-EMB accredited agencies for the schedule of the training",
    ppa: "Coordination with DENR-EMB accredited agencies for the schedule of Basic Training for MH",
    expectedOutcome:
      "All the Campus Admin including the PSU-GLH manager and the head of WMPC have completed /attended the training",
    responsibleUnits: "WMPC, MH,OP and Accounting and Finance",
    level: "CAMPUS",
    indicators: [
      {
        label: "Number of Managing Heads who attended and completed the whole course of the training",
        baseline: "12 (Two MH were already retired)",
        q1: "9", q2: "", q3: "", q4: "", total: "9",
      },
    ],
  },
  {
    seq: 4,
    sdgGoal: "",
    objective: "Accreditation of campus PCOs.",
    strategy: "Comply with the requirements for PCO accreditation.",
    ppa: "Establish a mentorship program to support newly designated PCOs by pairing them with experienced PCOs who can guide them through the accreditation process",
    expectedOutcome: "PCOs of 9 campuses and the PCO of PSU-GLH have accredited PCOs",
    responsibleUnits: "WMPC, AdOs and PCOs, Accounting and Finance",
    level: "CAMPUS",
    indicators: [{ label: "Number of accredited PCOs", baseline: "11", q1: "9", q2: "", q3: "", q4: "", total: "9" }],
  },
  {
    seq: 5,
    sdgGoal: "",
    objective: "Conduct regular water quality monitoring to assess compliance with PNSDW standards",
    strategy: "Monitoring of water Quality of the campuses with water",
    ppa: "Conduct water quality analysis by DOH accredited laboratory",
    expectedOutcome: "All campuses including the PSU-GLH conducted the water quality monitoring regularly",
    responsibleUnits: "WMPC, OP and Accounting and Finance",
    level: "CAMPUS",
    indicators: [
      { label: "Number of the campuses that conducted water quality monitoring", baseline: "9", q1: "9", q2: "sustain", q3: "sustain", q4: "sustain", total: "9" },
    ],
  },
  {
    seq: 6,
    sdgGoal: "",
    objective: "Forging of MOA between PSU Campuses with their respective LGUs",
    strategy:
      "Strengthen coordination and regular follow-ups with LGUs, streamline the MOA drafting and approval process, and conduct joint consultations or meetings to fast-track the forging of MOAs between PSU and LGUs across all campuses",
    ppa: "Meeting with LGUs to craft MOA on waste collection agreement",
    expectedOutcome: "9 campuses have approved MOA with LGU regarding waste collection",
    responsibleUnits: "WMPC/LGUs",
    level: "CAMPUS",
    indicators: [
      { label: "Number of campuses with approved MOA with their respective LGU", baseline: "6", q1: "", q2: "", q3: "3", q4: "", total: "3" },
    ],
  },
  {
    seq: 7,
    sdgGoal: "",
    objective: "Conduct Waste Profiling",
    strategy: "Coordinate with the utility and the head for the weighing of waste generated",
    ppa: "Identify and measure the types of waste generated by each campus and",
    expectedOutcome: "9 campuses and the PSU-GLH have conducted waste characterization and identification",
    responsibleUnits: "WMPC, PC, Utility",
    level: "CAMPUS",
    indicators: [
      { label: "Number of campuses that conduct waste profiling", baseline: "3", q1: "9", q2: "sustain", q3: "sustain", q4: "sustain", total: "9" },
    ],
  },
  {
    seq: 8,
    sdgGoal: "",
    objective:
      "Inventory of expired chemicals/reagents and hazardous waste generated in the campus and the establishment of a Hazardous Waste Room/ Area for storage.",
    strategy:
      "Provision of a checklist of expired chemicals and hazardous waste generated in the campuses; Establishment of Hazardous Waste Area",
    ppa: "Identify expired chemicals and hazardous waste generated on campuses, and establish a Hazardous Waste Room/Area for storage.",
    expectedOutcome:
      "9 campuses and the PSU-GLH have identified their hazardous waste generated and established a hazardous waste area",
    responsibleUnits: "WMPC, PCO, Utility Personnel and Housekeeping",
    level: "CAMPUS",
    indicators: [
      {
        label: "Number of campuses who identified expired chemicals and hazardous waste generated and established Hazardous Waste Area/Room",
        baseline: "2 have temporary hazardous waste facility",
        q1: "", q2: "3", q3: "3", q4: "3", total: "9",
      },
    ],
  },
  {
    seq: 9,
    sdgGoal: "",
    objective: "Establishment of compost pits/piles for campuses that require the facility and those campuses with enough spaces",
    strategy: "Provision of Compost pits/piles",
    ppa: "Coordination with the concerned officials for the construction of compost pits or compost pile",
    expectedOutcome: "campuses with enough space have compost pits/piles",
    responsibleUnits: "WMPC, PCO, Housekeeping, Engineering",
    level: "CAMPUS",
    indicators: [{ label: "Number of campuses with compost pits/piles", baseline: "4", q1: "", q2: "2", q3: "3", q4: "", total: "5" }],
  },
  {
    seq: 10,
    sdgGoal: "",
    objective: "Establishment of Materials Recovery Facility (MRF)",
    strategy:
      "Establish Materials Recovery Facilities (MRFs) by identifying suitable sites, securing necessary approvals, and allocating resources for construction and maintenance",
    ppa: "Construction of Materials Recovery Facility (MRF)",
    expectedOutcome: "9 campuses have MRF",
    responsibleUnits: "WMPC, PCO, Engineering",
    level: "CAMPUS",
    indicators: [{ label: "Number of Campuses with MRF", baseline: "2", q1: "", q2: "1", q3: "3", q4: "3", total: "7" }],
  },
];

/** The AOP activity that the WACS form supports (Conduct Waste Profiling). */
export const WASTE_PROFILING_ACTIVITY_SEQ = 7;
