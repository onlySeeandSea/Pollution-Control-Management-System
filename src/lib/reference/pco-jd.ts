/**
 * Content extracted from "JD-PSU -Pollution-Control OfficerFinal.docx"
 * (Job Description Manual, Pangasinan State University, Revision Code 01).
 * Text is kept as written in the source. Do not add duties that are not in the document.
 */

export const JD_HEADER = {
  manual: "Job Description Manual — Pangasinan State University",
  section: "Administration and Finance Management",
  jobTitle: "Campus Pollution Control Officer",
  revisionCode: "01",
  effectivityDate: "", // blank in source
  jdCode: "JD-PSU-", // number blank in source
};

export const JD_REPORTING_TO =
  "Campus-level PCO reports to the Campus Administrative Officer (the Managing Head of the Campus-level PCO) and to the Head of Waste Management and Pollution Control Officer.";

export const JD_REPORTING_STAFF = "None";

export interface JdDuty {
  no: number;
  text: string;
  items?: string[];
  /** Short label used in dropdowns. System-defined, derived from the text. */
  short: string;
}

export const JD_DUTIES: JdDuty[] = [
  {
    no: 1,
    short: "Compliance with environmental laws",
    text: "Together with the Managing Head, ensure compliance with the requirements of PD 1586, RA 6969, RA 8749, RA 9003, RA 9275, their respective implementing rules and regulations (IRRs), and other pertinent rules and regulations;",
  },
  {
    no: 2,
    short: "Campus-level policies",
    text: "Formulate policies and regulations at the campus level that align with DENR-EMB compliance mandates. These policies cover decisions at their level which does not need to be elevated to their heads for approval;",
  },
  {
    no: 3,
    short: "Environmental aspects & impacts (EMP / Contingency Plan)",
    text: "Identify significant environmental aspects and impacts of the campus' operational activities and recommend possible mitigating measures in the formulation/preparation and/or review of the Environmental Management Plan and Contingency Plan;",
  },
  {
    no: 4,
    short: "Permitting and registration",
    text: "Attend to all permitting and registration requirements of the campus prior to the construction, installation, or operation of pollution sources and control facilities;",
  },
  {
    no: 5,
    short: "Operation & maintenance of environmental facilities",
    text: "Ensure the proper performance, operation, and maintenance of environmental management facilities or systems of the establishment such as the following:",
    items: [
      "Wastewater treatment facilities;",
      "Air pollution control devices referred to in DAO 2000-03;",
      "Hazardous waste management storage areas (permanent or temporary);",
      "Solid waste segregation/management facilities (i.e. MRFs, sanitary landfills, composting facilities, etc.); and",
      "Environmental monitoring devices such as the Continuous Emission Monitoring Systems, Air Monitoring Stations, effluent flow metering/measuring devices, groundwater monitoring wells, and other environmental monitoring devices.",
    ],
  },
  {
    no: 6,
    short: "Offsite hazardous waste disposal (PTT, manifest, COT)",
    text: "Ensure that the hazardous wastes disposed offsite are covered by a Permit to Transport; each transport is covered by a hazardous waste manifest duly signed by the transporter and TSD facility; and with corresponding Certificate of Treatment (COT) duly signed by the TSD facility. Copies of the signed hazardous waste manifest and COT shall be submitted to the concerned EMB Regional Office in accordance with DENR Adm. Or. No. 2004-36",
  },
  {
    no: 7,
    short: "ECC / EMMP monitoring — CMR",
    text: "Monitor compliance to the requirements specified in the Environmental Compliance Certificate and the commitments stipulated in the Environmental Management and Monitoring Plans or Environmental Performance Report and Management Plans, and report the same in the Compliance Monitoring Report (CMR);",
  },
  {
    no: 8,
    short: "Emission standards / NAAQS — SMR",
    text: "Monitor activities pertaining to the installation or construction of pollution source and control facilities to ensure compliance with the National Emission Standards for Source Specific Air Pollutants and National Ambient Air Quality Standards and report monitoring results to DENR as part of the Self-Monitoring Report (SMR);",
  },
  {
    no: 9,
    short: "Effluent standards — SMR",
    text: "Monitor activities pertaining to the operation and maintenance of pollution control facilities to ensure compliance with the Effluent Standards and report monitoring results to DENR as part of the SMR;",
  },
  {
    no: 10,
    short: "Chemicals (PCL/CCO) and waste generation monitoring",
    text: "Monitor the use of chemicals, especially those listed under the Priority Chemicals List (PCL) and those with Chemical Control Orders (CCO) and the generation of solid and hazardous wastes. Monitoring data shall be submitted as part of the SMR and the PCL Compliance Certificate;",
  },
  {
    no: 11,
    short: "Submission of CMRs and SMRs",
    text: "Promptly submit CMRs and SMRs, duly accomplished and signed by the PCOs, approved and certified correct by the Managing Head, and notarized;",
  },
  {
    no: 12,
    short: "24-hour report — breakdown or release",
    text: "Report in writing within twenty-four (24) hours from the occurrence of any of the following environmental incident to the concerned EMB Regional Office, as the case may be:",
    items: [
      "Breakdown of any pollution source and/or control facility or monitoring instruments; or",
      "Releases (e.g. leaks, spills, etc.) of chemicals or hazardous wastes (listed in Annex 1 of this Order as well as the Priority List of Hazardous Substances as published by the Agency for Toxic Substances and Disease Registry of the Department of Health & Human Services of the United States of America) to environmental media.",
    ],
  },
  {
    no: 13,
    short: "24-hour report — exceedance of standards",
    text: "Report in writing within twenty-four (24) hours from securing of the results of laboratory analysis or from online monitoring instruments any exceedance to effluent and/or emission standards; The Report above shall include the following:",
    items: [
      "Date/time of the incident;",
      "Cause(s) of the incident; and",
      "Description of the incident detailing the following: estimated amount of chemicals or hazardous wastes, emissions, and/or effluents released to the receiving environment; and interim/contingency measures to mitigate any potential negative impacts.",
    ],
  },
  {
    no: 14,
    short: "SMR to Pollution Adjudication Board (pending case)",
    text: "Submit to the Pollution Adjudication Board a copy of the SMR duly received by the respective EMB Regional Office if the campus has pending case;",
  },
  {
    no: 15,
    short: "Technical conferences, hearings, meetings",
    text: "Attend, as duly authorized representative of the establishment, technical conferences, hearings, and meetings, especially on matters pertaining to pollution cases of the campus where he/she is designated;",
  },
  {
    no: 16,
    short: "Liaison officer to EMB",
    text: "As a liaison officer to EMB, keep himself/herself abreast with the requirements of the Department;",
  },
  {
    no: 17,
    short: "Environmental management activities / awareness",
    text: "Initiate and intensify environmental management activities including awareness campaign in the campus or entire university; and",
  },
  {
    no: 18,
    short: "Multi-partite monitoring team",
    text: "Participate in multi-partite monitoring team activities and meetings, where applicable.",
  },
];

export const JD_LIABILITY =
  "The PCO and the Managing Head shall be held jointly and severally liable for any violation of PD 1586, RA 6969, RA 8749, RA 9003, RA 9275, their respective IRRs, and other pertinent rules and regulations, committed by the establishment.";

export const JD_DECISION_AUTHORITY = [
  "Impose sanctions and penalties on noncompliant units at the campus level.",
  "Implement and enforce pollution control policies within the campus, ensuring compliance with relevant environmental regulations",
  "Coordinate with various officers to implement pollution prevention measures and make decisions about sustainable practices.",
  "Directly initiate corrective measures or response protocols when pollution problems arise.",
];

export const JD_BASIC_QUALIFICATIONS = [
  { key: "q_citizen", text: "Filipino citizen, of legal age, with good moral character, and mentally and physically healthy;" },
  { key: "q_fulltime", text: "Full-time employee of the establishment where he/she is being appointed/ designated as PCO;" },
  { key: "q_training", text: "Has completed the Basic PCO Training Course by an EMB-recognized training organization/institution within the last three (3) years." },
];

export const JD_COMPETENCY_REQUIREMENTS: Record<"A" | "B", string[]> = {
  A: [
    "Graduate of any related technical course",
    "Had reached the third year in tertiary level education",
    "Had been with the establishment for at least three (3) years in a supervisory position or in a responsible position or equivalent experience.",
  ],
  B: [
    "Licensed engineers/chemists with at least two (2) years relevant experience in environmental management",
    "Professionals in the field of engineering or physical and natural sciences with at least three (3) years relevant experience in environmental management",
    "Other professionals of appropriate discipline with at least five (5) years relevant experience in environmental management.",
  ],
};

export const JD_TRAINING = [
  "For Pollution Control Officers, mandatory 40 Hours Basic Pollution Control Officers Training from DENR EMB accredited training institutions.",
  "PCO accreditation and renewal every 3 years.",
  "Attendance to regular PCO trainings and conferences for updates",
];

/** Accreditation renewal interval stated in the JD. */
export const ACCREDITATION_VALIDITY_YEARS = 3;

export interface JdCompetency {
  key: string;
  group: string;
  label: string;
  desired: number;
}

export const JD_COMPETENCIES: JdCompetency[] = [
  { key: "core_champion", group: "Core Competencies", label: "People's Champion", desired: 4 },
  { key: "core_learner", group: "Core Competencies", label: "Continuous-Innovative Learner", desired: 4 },
  { key: "core_community", group: "Core Competencies", label: "Community Developer", desired: 4 },
  { key: "know_laws", group: "Knowledge", label: "In depth knowledge with the requirements of PD 1586, RA 6969, RA 8749, RA 9003, RA 9275, their IRRs, and other pertinent rules and regulations", desired: 4 },
  { key: "org_rules", group: "Organizational Knowledge", label: "Understanding of the rules, procedures, and processes of different offices relevant to the operations of the unit", desired: 4 },
  { key: "org_values", group: "Organizational Knowledge", label: "Articulates PSU's core values, mission, and vision", desired: 4 },
  { key: "org_policies", group: "Organizational Knowledge", label: "Understanding of the university policies and regulations on administrative services", desired: 4 },
  { key: "org_structure", group: "Organizational Knowledge", label: "Familiarity with the organizational structure and key personnel", desired: 4 },
  { key: "plan_goals", group: "Strategic and Organizational Planning", label: "Integrates the organization's long-term goals into daily activities and decision-making", desired: 4 },
  { key: "plan_process", group: "Strategic and Organizational Planning", label: "Comprehension of the day-to-day processes and procedures that support strategic goals", desired: 4 },
  { key: "plan_communicate", group: "Strategic and Organizational Planning", label: "Communicates strategic and operational plans to relevant parties", desired: 4 },
  { key: "plan_kpi", group: "Strategic and Organizational Planning", label: "Knowledge of KPIs and metrics relevant to strategic and operational goals", desired: 4 },
  { key: "skill_comm", group: "Skills", label: "Oral and Written Communication Skills", desired: 4 },
  { key: "skill_computer", group: "Skills", label: "Computer Literacy", desired: 4 },
  { key: "skill_problem", group: "Skills", label: "Problem Solving skills", desired: 4 },
  { key: "skill_coord", group: "Skills", label: "Coordination Skills", desired: 4 },
];

export const JD_COMPETENCY_LEGEND: Record<number, string> = {
  5: "Employee exceeded expectations. S/he served as role model to others.",
  4: "Employee consistently met expectations and occasionally exceeded expectations.",
  3: "Employee consistently met expectations.",
  2: "Employee met expectations but not consistently. S/he needed assistance to enable him/her to demonstrate needed competency.",
  1: "Employee did not meet expectations. S/he needed assistance and opportunities to demonstrate needed competency.",
};

export const JD_SKILL_INDICATORS: { skill: string; indicators: string[] }[] = [
  {
    skill: "Oral and Written Communication Skills",
    indicators: [
      "Ability to accurately narrative and incident reports pertaining to compliance monitoring reports (CMR) and self-monitoring reports (SMR).",
      "Ability to accurately report to appropriate offices the campus or university compliance or nonconformance on the major environmental laws.",
    ],
  },
  {
    skill: "Computer Literacy",
    indicators: [
      "Knowledgeable on MS Office applications, both offline and online means.",
      "Knowledgeable on data computing applications like SPSS is an advantage.",
    ],
  },
  {
    skill: "Problem Solving Skills",
    indicators: [
      "Responds to environmental and administrative concerns in a scientific manner, anchored on university protocols and DENR EMB standard operating procedures.",
    ],
  },
  {
    skill: "Coordination Skills",
    indicators: [
      "Ability to coordinate professionally with related offices like office of the Campus Executive Directors, Office of the Administrative Officers, and University-level offices in carrying out key duties and responsibilities of an accredited PCO. This includes coordination with DENR EMB Region 1 on regular and as needed basis.",
    ],
  },
];

/** Facility types from Duty 5 (a)–(e). */
export const FACILITY_TYPES = [
  "Wastewater treatment facility",
  "Air pollution control device (DAO 2000-03)",
  "Hazardous waste storage area",
  "Solid waste segregation/management facility",
  "Environmental monitoring device",
] as const;

/**
 * Compliance record types. Each maps to the JD duty that names it.
 * The grouping into a list is system-defined; the names come from the JD.
 */
export const COMPLIANCE_RECORD_TYPES: { type: string; duty: number }[] = [
  { type: "Compliance Monitoring Report (CMR)", duty: 7 },
  { type: "Self-Monitoring Report (SMR)", duty: 8 },
  { type: "PCL Compliance Certificate", duty: 10 },
  { type: "Permit / Registration", duty: 4 },
  { type: "Permit to Transport (Hazardous Waste)", duty: 6 },
  { type: "Hazardous Waste Manifest", duty: 6 },
  { type: "Certificate of Treatment (COT)", duty: 6 },
  { type: "Environmental Management Plan / Contingency Plan", duty: 3 },
  { type: "Campus Policy / Regulation", duty: 2 },
  { type: "SMR copy to Pollution Adjudication Board", duty: 14 },
  { type: "Technical Conference / Hearing / Meeting", duty: 15 },
  { type: "Awareness Campaign / Environmental Activity", duty: 17 },
  { type: "Multi-partite Monitoring Team Activity", duty: 18 },
];

/** Incident types from Duties 12 and 13. */
export const INCIDENT_TYPES = [
  "Breakdown of pollution source / control facility / monitoring instrument",
  "Release (leak, spill, etc.) of chemicals or hazardous wastes",
  "Exceedance of effluent and/or emission standards",
] as const;

export const ENVIRONMENTAL_LAWS = ["PD 1586", "RA 6969", "RA 8749", "RA 9003", "RA 9275"];
