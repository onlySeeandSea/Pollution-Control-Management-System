"use client";

import { Dialog } from "@/components/ui/dialog";
import { useFeedback } from "@/components/ui/feedback";
import { LinkedDocuments } from "@/components/shared/documents";
import { formRecord, RecordFormDialog, toStringValues, type FieldDef, type FormValues } from "@/components/shared/record-form";
import { useData } from "@/lib/data/data-provider";
import { COMPLIANCE_RECORD_TYPES } from "@/lib/reference/pco-jd";
import type { ComplianceRecord, LinkedType, PcoOfficer } from "@/lib/types";

function officerFields(campuses: string[]): FieldDef[] {
  return [
    { key: "fullName", label: "Full name", type: "text", required: true },
    { key: "campus", label: "Campus", type: "select", required: true, options: campuses },
    { key: "designation", label: "Designation", type: "text", required: true },
    { key: "campusCategory", label: "Campus category (JD)", type: "select", options: [{ value: "A", label: "Category A" }, { value: "B", label: "Category B" }] },
    { key: "employmentStatus", label: "Employment status", type: "select", options: ["Full-time", "Part-time"], hint: "JD basic qualification (b): full-time employee." },
    { key: "designationDate", label: "Date designated", type: "date" },
    { key: "email", label: "Email", type: "email" },
    { key: "phone", label: "Phone", type: "text" },
    { key: "managingHead", label: "Managing Head (Campus Administrative Officer)", type: "text", wide: true },
    { key: "basicTrainingDate", label: "40-hour Basic PCO Training completed", type: "date" },
    { key: "basicTrainingProvider", label: "Training provider (DENR-EMB accredited)", type: "text" },
    { key: "accreditationNo", label: "PCO accreditation no.", type: "text" },
    {
      key: "accreditationDate",
      label: "Accreditation date",
      type: "date",
      hint: "Renewal is computed as +3 years (JD).",
      validate: (v, all) => (v && !all.accreditationNo.trim() ? "Enter the accreditation number too." : ""),
    },
    { key: "status", label: "Status", type: "select", required: true, options: ["Active", "Inactive"] },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];
}

const OFFICER_KEYS = ["fullName", "campus", "designation", "campusCategory", "employmentStatus", "designationDate", "email", "phone", "managingHead", "basicTrainingDate", "basicTrainingProvider", "accreditationNo", "accreditationDate", "status", "remarks"];

export function OfficerDialog({ officer, onClose }: { officer: PcoOfficer | null; onClose: () => void }) {
  const { settings, create, update } = useData();
  const { toast } = useFeedback();
  const initial = officer
    ? toStringValues(officer, OFFICER_KEYS)
    : { ...Object.fromEntries(OFFICER_KEYS.map((k) => [k, ""])), designation: "Campus Pollution Control Officer", status: "Active", employmentStatus: "Full-time" };
  return (
    <RecordFormDialog
      open
      onClose={onClose}
      title={officer ? "Edit PCO profile" : "Add Pollution Control Officer"}
      fields={officerFields(settings.campuses)}
      initial={initial}
      onSubmit={async (v) => {
        const patch = formRecord<Omit<PcoOfficer, "id" | "createdAt" | "updatedAt" | "qualifications" | "competencyRatings" | "competencyAssessedOn">>(v, { campusCategory: v.campusCategory as PcoOfficer["campusCategory"], employmentStatus: v.employmentStatus as PcoOfficer["employmentStatus"], status: v.status as PcoOfficer["status"] });
        if (officer) {
          await update("pco_officers", officer.id, patch, { audit: `Updated PCO profile of ${v.fullName}` });
          toast.success("Profile updated");
        } else {
          await create("pco_officers", { ...patch, qualifications: {}, competencyRatings: {}, competencyAssessedOn: "" }, { audit: `Added PCO ${v.fullName}` });
          toast.success("Officer added");
        }
      }}
    />
  );
}

const COMPLIANCE_KEYS = ["recordType", "title", "officerId", "campus", "periodCovered", "dueDate", "submittedDate", "submittedTo", "status", "remarks"];

export function ComplianceDialog({ record, onClose, presetOfficerId }: { record: ComplianceRecord | null; onClose: () => void; presetOfficerId?: string }) {
  const { data, settings, create, update } = useData();
  const { toast } = useFeedback();
  const fields: FieldDef[] = [
    { key: "recordType", label: "Record type", type: "select", required: true, options: COMPLIANCE_RECORD_TYPES.map((c) => ({ value: c.type, label: `${c.type} — JD duty ${c.duty}` })), wide: true },
    { key: "title", label: "Title", type: "text", required: true, wide: true, placeholder: "e.g. SMR — 1st Quarter 2028" },
    { key: "officerId", label: "Pollution Control Officer", type: "select", options: data.pco_officers.map((o) => ({ value: o.id, label: `${o.fullName} — ${o.campus}` })) },
    { key: "campus", label: "Campus", type: "select", required: true, options: settings.campuses },
    { key: "periodCovered", label: "Period covered", type: "text", placeholder: "e.g. Jan–Mar 2028" },
    { key: "submittedTo", label: "Submitted to", type: "text", placeholder: "e.g. EMB Region 1" },
    { key: "dueDate", label: "Due date", type: "date" },
    { key: "status", label: "Status", type: "select", required: true, options: ["Pending", "In Preparation", "Submitted"] },
    {
      key: "submittedDate",
      label: "Date submitted",
      type: "date",
      validate: (v, all) => (all.status === "Submitted" && !v ? "Enter the submission date for a submitted record." : v && all.status !== "Submitted" ? 'Set status to "Submitted" or clear this date.' : ""),
    },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];
  const initial = record ? toStringValues(record, COMPLIANCE_KEYS) : { ...Object.fromEntries(COMPLIANCE_KEYS.map((k) => [k, ""])), status: "Pending", officerId: presetOfficerId ?? "", campus: data.pco_officers.find((o) => o.id === presetOfficerId)?.campus ?? "" };
  return (
    <RecordFormDialog
      open
      onClose={onClose}
      title={record ? "Edit compliance record" : "New compliance record"}
      description="CMRs and SMRs must be signed by the PCO, approved and certified by the Managing Head, and notarized (JD duty 11)."
      fields={fields}
      initial={initial}
      onSubmit={async (v: FormValues) => {
        const duty = COMPLIANCE_RECORD_TYPES.find((c) => c.type === v.recordType)?.duty ?? 7;
        const patch = formRecord<Omit<ComplianceRecord, "id" | "createdAt" | "updatedAt">>(v, { dutyNo: duty, status: v.status as ComplianceRecord["status"] });
        if (record) await update("compliance_records", record.id, patch, { audit: `Updated compliance record "${v.title}"` });
        else await create("compliance_records", patch, { audit: `Created compliance record "${v.title}"` });
        toast.success(record ? "Record updated" : "Record created");
      }}
    />
  );
}

export function FilesDialog({ linkedType, linkedId, title, category, campus, onClose }: { linkedType: Exclude<LinkedType, "">; linkedId: string; title: string; category: string; campus?: string; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} title={title} size="lg">
      <LinkedDocuments linkedType={linkedType} linkedId={linkedId} defaultCategory={category} campus={campus} />
    </Dialog>
  );
}

