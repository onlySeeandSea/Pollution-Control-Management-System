/**
 * Structure of "WACS -standardized form.xlsx".
 *
 * Sheet "WACS " (A1:K66): 5-day weighing per sub-category.
 *   A = Building (merged A4:A65), B:C = Waste Category (merged per category),
 *   D:E = Sub-Category (merged per row), F..J = Day 1..DAY 5 weight (kg), K = Total.
 * Sheet "WASTE CLASSIFICATION" (A1:P64): monthly amount per building per class.
 *
 * Labels are kept exactly as in the source. `row` is the original Excel row
 * number, used to export/import the original layout.
 */

export type WacsRowKind = "item" | "group" | "groupTotal" | "subtotal" | "grandTotal";

export interface WacsRow {
  row: number;
  kind: WacsRowKind;
  /** Stable code used in the database (wacs_entries.item_code). */
  code: string;
  label: string;
  category: WacsCategoryCode;
  /** Group code for items/totals inside a sub-category group (PAPER, PLASTICS…). */
  group?: string;
  /** "OTHERS (SPECIFY)" rows carry a free-text specification. */
  specify?: boolean;
}

export type WacsCategoryCode = "BIO" | "REC" | "RPR" | "RFD" | "SPW" | "ALL";

export interface WacsCategory {
  code: WacsCategoryCode;
  label: string;
  /** Merged range rows in column B. */
  firstRow: number;
  lastRow: number;
  color: string;
}

export const WACS_CATEGORIES: WacsCategory[] = [
  { code: "BIO", label: "BIODEGRADABLES", firstRow: 4, lastRow: 8, color: "#2f9e44" },
  { code: "REC", label: "RECYCLABLES", firstRow: 9, lastRow: 36, color: "#1c3fd1" },
  { code: "RPR", label: "RESIDUAL WITH POTENTIAL FOR RECYCLING", firstRow: 37, lastRow: 47, color: "#e0a800" },
  { code: "RFD", label: "RESIDUAL FOR DISPOSAL", firstRow: 48, lastRow: 52, color: "#9c36b5" },
  { code: "SPW", label: "SPECIAL WASTES", firstRow: 53, lastRow: 65, color: "#d9480f" },
];

const r = (
  row: number,
  kind: WacsRowKind,
  code: string,
  label: string,
  category: WacsCategoryCode,
  group?: string,
  specify?: boolean,
): WacsRow => ({ row, kind, code, label, category, group, specify });

export const WACS_ROWS: WacsRow[] = [
  // BIODEGRADABLES
  r(4, "item", "BIO_FOOD", "FOOD/KITCHEN WASTE", "BIO"),
  r(5, "item", "BIO_GARDEN", "GARDEN/PARK WASTE", "BIO"),
  r(6, "item", "BIO_AGRI", "AGRI/FARM WASTE", "BIO"),
  r(7, "item", "BIO_LIVESTOCK", "LIVESTOCK WASTE", "BIO"),
  r(8, "subtotal", "BIO_SUBTOTAL", "SUB-TOTAL", "BIO"),
  // RECYCLABLES
  r(9, "group", "REC_PAPER", "PAPER", "REC", "PAPER"),
  r(10, "item", "REC_PAPER_SWL", "SELECTED WHITE LEDGER", "REC", "PAPER"),
  r(11, "item", "REC_PAPER_ONP", "OLD NEWSPAPER", "REC", "PAPER"),
  r(12, "item", "REC_PAPER_OCC", "OLD CORRUGATED CARTONS", "REC", "PAPER"),
  r(13, "item", "REC_PAPER_MIXED", "MIXED PAPER", "REC", "PAPER"),
  r(14, "item", "REC_PAPER_UBC", "USED BEVERAGES CARTONS", "REC", "PAPER"),
  r(15, "groupTotal", "REC_PAPER_TOTAL", "TOTAL", "REC", "PAPER"),
  r(16, "group", "REC_PLASTICS", "PLASTICS", "REC", "PLASTICS"),
  r(17, "item", "REC_PL_PET", "PET (WATER/JUICE/SODA BOTTLES, ETC.)", "REC", "PLASTICS"),
  r(18, "item", "REC_PL_HDPE", "HDPE (DETERGENT/PERSONAL CARE/SOYSAUCE/BEVERAGE BOTTLES, ETC.)", "REC", "PLASTICS"),
  r(19, "item", "REC_PL_PVC", "PVC (PIPES, FITTINGS, LINOLEUM, ETC.)", "REC", "PLASTICS"),
  r(20, "item", "REC_PL_LDPE", "LDPE (SQUEEZABLE TUBE/BOTTLES, ETC.)", "REC", "PLASTICS"),
  r(21, "item", "REC_PL_PP", "PP (BOTTLE CAPS, FOOD CONTAINERS, ETC.)", "REC", "PLASTICS"),
  r(22, "item", "REC_PL_PS", "PS ( CLEAR CUPS, CUTTERIES, STYRO, ETC.)", "REC", "PLASTICS"),
  r(23, "item", "REC_PL_OTHERS", "OTHERS (SPECIFY)", "REC", "PLASTICS", true),
  r(24, "groupTotal", "REC_PLASTICS_TOTAL", "TOTAL", "REC", "PLASTICS"),
  r(25, "group", "REC_GLASS", "GLASS", "REC", "GLASS"),
  r(26, "item", "REC_GL_BOTTLES", "BOTTLES", "REC", "GLASS"),
  r(27, "item", "REC_GL_FLAT", "FLAT GLASS", "REC", "GLASS"),
  r(28, "item", "REC_GL_CULLETS", "CULLETS", "REC", "GLASS"),
  r(29, "groupTotal", "REC_GLASS_TOTAL", "TOTAL", "REC", "GLASS"),
  r(30, "group", "REC_METALS", "METALS", "REC", "METALS"),
  r(31, "item", "REC_MT_TIN", "TIN", "REC", "METALS"),
  r(32, "item", "REC_MT_ALUMINUM", "ALUMINUM", "REC", "METALS"),
  r(33, "item", "REC_MT_STEEL", "STEEL", "REC", "METALS"),
  r(34, "item", "REC_MT_COPPER", "COPPER", "REC", "METALS"),
  r(35, "groupTotal", "REC_METALS_TOTAL", "TOTAL", "REC", "METALS"),
  r(36, "subtotal", "REC_SUBTOTAL", "SUB-TOTAL", "REC"),
  // RESIDUAL WITH POTENTIAL FOR RECYCLING
  r(37, "group", "RPR_FLEX", "FLEXIBLE PLASTICS", "RPR", "FLEX"),
  r(38, "item", "RPR_FLEX_BAGS", "GROCERY & FOOD BAGS", "RPR", "FLEX"),
  r(39, "item", "RPR_FLEX_SACHETS", "POUCHES/SACHETS/WRAPPERS", "RPR", "FLEX"),
  r(40, "item", "RPR_FLEX_STRAW", "DRINKING STRAW", "RPR", "FLEX"),
  r(41, "item", "RPR_FLEX_TARP", "TARPAULINS", "RPR", "FLEX"),
  r(42, "groupTotal", "RPR_FLEX_TOTAL", "TOTAL", "RPR", "FLEX"),
  r(43, "item", "RPR_LEATHER", "LEATHER", "RPR"),
  r(44, "item", "RPR_RUBBER", "RUBBER", "RPR"),
  r(45, "item", "RPR_TEXTILE", "TEXTILE", "RPR"),
  r(46, "item", "RPR_OTHERS", "OTHERS (SPECIFY)", "RPR", undefined, true),
  r(47, "subtotal", "RPR_SUBTOTAL", "SUB-TOTAL", "RPR"),
  // RESIDUAL FOR DISPOSAL
  r(48, "item", "RFD_SANITARY", "SANITARY COMPOSITES", "RFD"),
  r(49, "item", "RFD_SOILED_PAPER", "SOILED PAPER", "RFD"),
  r(50, "item", "RFD_SOILED_FILMS", "SOILED PLASTIC FILMS", "RFD"),
  r(51, "item", "RFD_OTHERS", "OTHERS (SPECIFY)", "RFD", undefined, true),
  r(52, "subtotal", "RFD_SUBTOTAL", "SUB-TOTAL", "RFD"),
  // SPECIAL WASTES
  r(53, "group", "SPW_HAZ", "HAZARDOUS WASTE", "SPW", "HAZ"),
  r(54, "item", "SPW_HAZ_WEEE", "WEEE", "SPW", "HAZ"),
  r(55, "item", "SPW_HAZ_HHCW", "HOUSEHOLD HEALTHCARE WASTE", "SPW", "HAZ"),
  r(56, "item", "SPW_HAZ_LIGHTING", "LIGHTING", "SPW", "HAZ"),
  r(57, "item", "SPW_HAZ_CHEM", "CHEMICALS & THEIR CONTAINERS", "SPW", "HAZ"),
  r(58, "groupTotal", "SPW_HAZ_TOTAL", "TOTAL", "SPW", "HAZ"),
  r(59, "item", "SPW_HEALTHCARE", "HEALTHCARE WASTE - HOSPITALS, CLINICS, ETC.", "SPW"),
  r(60, "group", "SPW_BULKY", "BULKY WASTES", "SPW", "BULKY"),
  r(61, "item", "SPW_BULKY_YARD", "BULKY YARD WASTE", "SPW", "BULKY"),
  r(62, "item", "SPW_BULKY_DEBRIS", "CONSTRUCTION/DISASTER DEBRIS", "SPW", "BULKY"),
  r(63, "item", "SPW_BULKY_TIRE", "RUBBER TIRE", "SPW", "BULKY"),
  r(64, "groupTotal", "SPW_BULKY_TOTAL", "TOTAL", "SPW", "BULKY"),
  r(65, "subtotal", "SPW_SUBTOTAL", "SUB-TOTAL", "SPW"),
  // GRAND TOTAL
  r(66, "grandTotal", "GRAND_TOTAL", "TOTAL", "ALL"),
];

export const WACS_ITEMS = WACS_ROWS.filter((x) => x.kind === "item");
export const WACS_DAYS = ["Day 1", "Day 2", "Day 3", "Day 4", "DAY 5"] as const;
export const WACS_DAY_COUNT = 5;

/* ---------------- Sheet "WASTE CLASSIFICATION" ---------------- */

/** Buildings in source order. `source` keeps the original spelling. */
export const WC_BUILDINGS: { name: string; source: string }[] = [
  { name: "Admin Building", source: "Admin Building" },
  { name: "Educ. Building", source: "Educ. Building" },
  { name: "Academic Building", source: "Academic Building" },
  { name: "Techvoc. Building", source: "Techvoc. Building" },
  { name: "Legacy Building", source: "Legacy Building" },
  { name: "Grand Building", source: "Grand Building" },
  { name: "Oval Field Building", source: "Oval Field Building" },
  { name: "Science Lab Building", source: "Science Lab Building" },
  { name: "NatSci Building", source: "NatSci Building" },
  { name: "Infirmary Building", source: "Infirmary Building" },
  { name: "Convention Hall", source: "Convention Hall" },
  { name: "Registrar Building", source: "Registar Building" },
];

export const WC_CLASSIFICATIONS: { name: string; source: string; color: string }[] = [
  { name: "Biodegradable", source: "Biodegradable", color: "#2f9e44" },
  { name: "Recyclable", source: "Recyclable", color: "#1c3fd1" },
  { name: "Residual Waste", source: "Resdidual Waste", color: "#e0a800" },
  { name: "Hazardous Waste", source: "Hazardous Waste", color: "#9c36b5" },
  { name: "Special Waste", source: "Special Waste", color: "#d9480f" },
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * Values transcribed from the "WASTE CLASSIFICATION" sheet of the reference workbook.
 * "None" → 0 kg. The source does not state a year (see docs/REQUIREMENTS.md §3.1).
 * [building, classification, month (1-12), kg]
 */
export const WC_REFERENCE_VALUES: [string, string, number, number][] = [
  ["Admin Building", "Biodegradable", 1, 29], ["Admin Building", "Biodegradable", 2, 11],
  ["Admin Building", "Recyclable", 1, 55], ["Admin Building", "Recyclable", 2, 17],
  ["Admin Building", "Residual Waste", 1, 0], ["Admin Building", "Residual Waste", 2, 0],
  ["Admin Building", "Hazardous Waste", 1, 0], ["Admin Building", "Hazardous Waste", 2, 0],
  ["Admin Building", "Special Waste", 1, 0], ["Admin Building", "Special Waste", 2, 0],
  ["Educ. Building", "Biodegradable", 1, 13], ["Educ. Building", "Biodegradable", 2, 4],
  ["Educ. Building", "Recyclable", 1, 42], ["Educ. Building", "Recyclable", 2, 8.4],
  ["Educ. Building", "Residual Waste", 1, 0], ["Educ. Building", "Residual Waste", 2, 0],
  ["Educ. Building", "Hazardous Waste", 1, 0], ["Educ. Building", "Hazardous Waste", 2, 0],
  ["Educ. Building", "Special Waste", 1, 0], ["Educ. Building", "Special Waste", 2, 0],
  ["Academic Building", "Biodegradable", 1, 13], ["Academic Building", "Biodegradable", 2, 6.5],
  ["Academic Building", "Recyclable", 1, 29], ["Academic Building", "Recyclable", 2, 5],
  ["Academic Building", "Residual Waste", 1, 0], ["Academic Building", "Residual Waste", 2, 0],
  ["Academic Building", "Hazardous Waste", 1, 0], ["Academic Building", "Hazardous Waste", 2, 0],
  ["Academic Building", "Special Waste", 1, 0], ["Academic Building", "Special Waste", 2, 0],
  ["Techvoc. Building", "Biodegradable", 1, 30], ["Techvoc. Building", "Biodegradable", 2, 4],
  ["Techvoc. Building", "Recyclable", 1, 57], ["Techvoc. Building", "Recyclable", 2, 9.5],
  ["Techvoc. Building", "Residual Waste", 1, 0], ["Techvoc. Building", "Residual Waste", 2, 0],
  ["Techvoc. Building", "Hazardous Waste", 1, 0], ["Techvoc. Building", "Hazardous Waste", 2, 0],
  ["Techvoc. Building", "Special Waste", 1, 0], ["Techvoc. Building", "Special Waste", 2, 0],
];

export const WC_REFERENCE_SOURCE = "WACS -standardized form.xlsx (sheet: WASTE CLASSIFICATION)";
export const WC_REFERENCE_ASSUMED_YEAR = 2025;
