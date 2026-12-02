/** A renderer-neutral report description. Rendered to HTML (print), PDF and XLSX. */

export interface ReportColumn {
  label: string;
  /** Relative width weight. */
  width?: number;
  align?: "left" | "right" | "center";
}

export type RowStyle = "normal" | "bold" | "group" | "subtotal" | "total";

export type ReportSection =
  | { kind: "kv"; heading?: string; pairs: [string, string][] }
  | { kind: "stats"; heading?: string; items: { label: string; value: string }[] }
  | { kind: "text"; heading?: string; text: string }
  | {
      kind: "table";
      heading?: string;
      columns: ReportColumn[];
      rows: (string | number)[][];
      rowStyles?: RowStyle[];
      emptyText?: string;
    };

export interface Signatory {
  label: string;
  name: string;
  title: string;
}

export interface ReportSpec {
  title: string;
  subtitle?: string;
  period?: string;
  office?: string;
  generatedAt: string;
  generatedBy?: string;
  orientation?: "portrait" | "landscape";
  sections: ReportSection[];
  signatories?: Signatory[];
  /** Shown prominently, e.g. when sample data is included. */
  notice?: string;
  fileBase: string;
}

export const INSTITUTION_LINES = {
  republic: "Republic of the Philippines",
  name: "PANGASINAN STATE UNIVERSITY",
  location: "Lingayen, Pangasinan",
};
