"use client";

import { RecordFormDialog, toStringValues, type FieldDef } from "@/components/shared/record-form";
import { useFeedback } from "@/components/ui/feedback";
import { useData } from "@/lib/data/data-provider";
import type { AopAccomplishment, AopActivity, AopIndicator, AopPlan } from "@/lib/types";

const ACTIVITY_FIELDS: FieldDef[] = [
  { key: "objective", label: "Objectives", type: "textarea", required: true, wide: true },
  { key: "strategy", label: "Strategies", type: "textarea", wide: true },
  { key: "ppa", label: "Programs / Projects / Activities", type: "textarea", required: true, wide: true },
  { key: "expectedOutcome", label: "Expected outcome / outputs", type: "textarea", wide: true },
  { key: "responsibleUnits", label: "Responsible work units", type: "text", required: true },
  { key: "level", label: "University / Campus", type: "select", required: true, options: ["UNIVERSITY", "CAMPUS"] },
  { key: "sdgGoal", label: "SDG / CHED Goal / ILO / SG", type: "text", hint: "Blank for all activities in the source AOP." },
  { key: "responsiblePerson", label: "Responsible person (monitoring)", type: "text" },
  { key: "targetDate", label: "Target completion date", type: "date" },
  { key: "status", label: "Implementation status", type: "select", required: true, options: ["Not Started", "Ongoing", "Completed", "Delayed"] },
  { key: "remarks", label: "Remarks", type: "textarea", wide: true },
];
const ACTIVITY_KEYS = ACTIVITY_FIELDS.map((f) => f.key);

const targetValidate = (v: string) => (v && v.toLowerCase() !== "sustain" && !isFinite(Number(v)) ? 'Use a number, "sustain", or leave blank.' : "");

const INDICATOR_FIELDS: FieldDef[] = [
  { key: "label", label: "Key Performance Indicator (KPI)", type: "textarea", required: true, wide: true },
  { key: "baseline", label: "Baseline data 2027", type: "text", wide: true },
  { key: "q1", label: "1st quarter target", type: "text", validate: targetValidate },
  { key: "q2", label: "2nd quarter target", type: "text", validate: targetValidate },
  { key: "q3", label: "3rd quarter target", type: "text", validate: targetValidate },
  { key: "q4", label: "4th quarter target", type: "text", validate: targetValidate },
  { key: "total", label: "Total target", type: "number", required: true, min: 0 },
  {
    key: "aggregation",
    label: "How progress is measured",
    type: "select",
    required: true,
    options: [
      { value: "sum", label: "Cumulative (sum of quarterly actuals)" },
      { value: "sustain", label: "Sustained level (latest quarterly actual)" },
    ],
  },
];
const INDICATOR_KEYS = INDICATOR_FIELDS.map((f) => f.key);

export function ActivityDialog({ plan, activity, onClose }: { plan: AopPlan; activity: AopActivity | null; onClose: () => void }) {
  const { data, create, update, createMany } = useData();
  const { toast } = useFeedback();
  const fields = activity ? ACTIVITY_FIELDS : [...ACTIVITY_FIELDS, ...INDICATOR_FIELDS.map((f) => ({ ...f, key: `ind_${f.key}`, label: `First KPI — ${f.label}` }))];
  const initial = activity
    ? toStringValues(activity, ACTIVITY_KEYS)
    : {
        ...Object.fromEntries(fields.map((f) => [f.key, ""])),
        level: "CAMPUS",
        status: "Not Started",
        responsibleUnits: "WMPC",
        ind_aggregation: "sum",
      };
  return (
    <RecordFormDialog
      open
      size="xl"
      onClose={onClose}
      title={activity ? `Edit activity ${activity.seq}` : "New AOP activity"}
      description={activity ? undefined : "Activities from the official AOP are already loaded. Add new ones only for approved plan revisions."}
      fields={fields}
      initial={initial}
      onSubmit={async (v) => {
        const base = Object.fromEntries(ACTIVITY_KEYS.map((k) => [k, v[k]])) as Record<string, string>;
        const patch = { ...base, level: v.level as AopActivity["level"], status: v.status as AopActivity["status"] };
        if (activity) {
          await update("aop_activities", activity.id, patch, { audit: `Updated AOP activity ${activity.seq}` });
          toast.success("Activity updated");
        } else {
          const seq = Math.max(0, ...data.aop_activities.filter((a) => a.planId === plan.id).map((a) => a.seq)) + 1;
          const act = await create("aop_activities", { ...patch, planId: plan.id, seq } as Omit<AopActivity, "id" | "createdAt" | "updatedAt">, { audit: `Created AOP activity ${seq}` });
          await createMany(
            "aop_indicators",
            [
              {
                activityId: act.id,
                seq: 1,
                label: v.ind_label,
                baseline: v.ind_baseline,
                q1: v.ind_q1,
                q2: v.ind_q2,
                q3: v.ind_q3,
                q4: v.ind_q4,
                total: v.ind_total,
                aggregation: v.ind_aggregation as AopIndicator["aggregation"],
              },
            ],
            { audit: false },
          );
          toast.success("Activity created", `Activity ${seq}`);
        }
      }}
    />
  );
}

export function IndicatorDialog({ activity, indicator, onClose }: { activity: AopActivity; indicator: AopIndicator | null; onClose: () => void }) {
  const { data, create, update } = useData();
  const { toast } = useFeedback();
  return (
    <RecordFormDialog
      open
      onClose={onClose}
      title={indicator ? "Edit KPI and targets" : "Add KPI"}
      description="Quarterly targets accept a number, “sustain”, or blank — as in the AOP."
      fields={INDICATOR_FIELDS}
      initial={indicator ? toStringValues(indicator, INDICATOR_KEYS) : { ...Object.fromEntries(INDICATOR_KEYS.map((k) => [k, ""])), aggregation: "sum" }}
      onSubmit={async (v) => {
        const patch = { ...v, aggregation: v.aggregation as AopIndicator["aggregation"] };
        if (indicator) await update("aop_indicators", indicator.id, patch, { audit: `Updated KPI of activity ${activity.seq}` });
        else {
          const seq = Math.max(0, ...data.aop_indicators.filter((i) => i.activityId === activity.id).map((i) => i.seq)) + 1;
          await create("aop_indicators", { ...patch, activityId: activity.id, seq } as Omit<AopIndicator, "id" | "createdAt" | "updatedAt">, { audit: `Added KPI to activity ${activity.seq}` });
        }
        toast.success("KPI saved");
      }}
    />
  );
}

export function AccomplishmentDialog({
  activity,
  indicators,
  record,
  presetQuarter,
  onClose,
}: {
  activity: AopActivity;
  indicators: AopIndicator[];
  record: AopAccomplishment | null;
  presetQuarter?: 1 | 2 | 3 | 4;
  onClose: () => void;
}) {
  const { create, update } = useData();
  const { toast } = useFeedback();
  const fields: FieldDef[] = [
    { key: "indicatorId", label: "Key Performance Indicator", type: "select", required: true, options: indicators.map((i) => ({ value: i.id, label: i.label })), wide: true },
    { key: "quarter", label: "Quarter", type: "select", required: true, options: [{ value: "1", label: "1st quarter" }, { value: "2", label: "2nd quarter" }, { value: "3", label: "3rd quarter" }, { value: "4", label: "4th quarter" }] },
    { key: "actualValue", label: "Actual accomplishment (count)", type: "number", required: true, min: 0, hint: "Same unit as the KPI (e.g. number of campuses, meetings, PCOs)." },
    { key: "implementationDate", label: "Implementation date", type: "date", required: true },
    { key: "accomplishment", label: "Actual accomplishment (narrative)", type: "textarea", required: true, wide: true },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];
  const keys = fields.map((f) => f.key);
  return (
    <RecordFormDialog
      open
      onClose={onClose}
      title={record ? "Edit accomplishment" : "Record accomplishment"}
      description={`Activity ${activity.seq}: ${activity.ppa}`}
      fields={fields}
      initial={
        record
          ? toStringValues(record, keys)
          : { ...Object.fromEntries(keys.map((k) => [k, ""])), indicatorId: indicators.length === 1 ? indicators[0].id : "", quarter: presetQuarter ? String(presetQuarter) : "" }
      }
      onSubmit={async (v) => {
        const patch = {
          indicatorId: v.indicatorId,
          quarter: Number(v.quarter) as AopAccomplishment["quarter"],
          actualValue: Number(v.actualValue),
          implementationDate: v.implementationDate,
          accomplishment: v.accomplishment,
          remarks: v.remarks,
          activityId: activity.id,
        };
        if (record) await update("aop_accomplishments", record.id, patch, { audit: `Updated Q${v.quarter} accomplishment of activity ${activity.seq}` });
        else await create("aop_accomplishments", patch, { audit: `Recorded Q${v.quarter} accomplishment for activity ${activity.seq}` });
        if (!record && activity.status === "Not Started") await update("aop_activities", activity.id, { status: "Ongoing" }, { audit: `Activity ${activity.seq} status → Ongoing` });
        toast.success("Accomplishment saved");
      }}
    />
  );
}
