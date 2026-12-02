"use client";

import { useState, type ReactNode } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type FieldType = "text" | "textarea" | "select" | "date" | "datetime" | "number" | "email";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: (string | { value: string; label: string })[];
  hint?: ReactNode;
  /** Occupy both columns. */
  wide?: boolean;
  min?: number;
  placeholder?: string;
  validate?: (value: string, all: Record<string, string>) => string;
}

export type FormValues = Record<string, string>;

/** ISO timestamp → value for <input type="datetime-local"> in local time. */
export function isoToLocalInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function localInputToIso(v: string): string {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "" : d.toISOString();
}

export function validateForm(fields: FieldDef[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = (values[f.key] ?? "").trim();
    if (f.required && !v) errors[f.key] = `${f.label} is required.`;
    else if (v && f.type === "number" && (!isFinite(Number(v)) || (f.min !== undefined && Number(v) < f.min)))
      errors[f.key] = f.min !== undefined ? `Enter a number ≥ ${f.min}.` : "Enter a valid number.";
    else if (v && f.type === "email" && !/^\S+@\S+\.\S+$/.test(v)) errors[f.key] = "Enter a valid email address.";
    else if (f.validate) {
      const e = f.validate(v, values);
      if (e) errors[f.key] = e;
    }
  }
  return errors;
}

export function FormFields({
  fields,
  values,
  errors,
  onChange,
  idPrefix,
  disabled,
}: {
  fields: FieldDef[];
  values: FormValues;
  errors: Record<string, string>;
  onChange: (key: string, value: string) => void;
  idPrefix: string;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `${idPrefix}-${f.key}`;
        const common = {
          id,
          value: values[f.key] ?? "",
          disabled,
          "aria-invalid": !!errors[f.key],
          placeholder: f.placeholder,
        };
        let control: ReactNode;
        if (f.type === "textarea") control = <Textarea {...common} onChange={(e) => onChange(f.key, e.target.value)} />;
        else if (f.type === "select")
          control = (
            <Select {...common} onChange={(e) => onChange(f.key, e.target.value)}>
              {!f.required ? <option value="">—</option> : <option value="">Choose…</option>}
              {(f.options ?? []).map((o) => {
                const opt = typeof o === "string" ? { value: o, label: o } : o;
                return (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                );
              })}
            </Select>
          );
        else
          control = (
            <Input
              {...common}
              type={f.type === "datetime" ? "datetime-local" : f.type === "number" ? "number" : f.type}
              inputMode={f.type === "number" ? "decimal" : undefined}
              step={f.type === "number" ? "any" : undefined}
              min={f.min}
              onChange={(e) => onChange(f.key, e.target.value)}
            />
          );
        return (
          <Field key={f.key} label={f.label} htmlFor={id} required={f.required} error={errors[f.key]} hint={f.hint} className={cn(f.wide && "sm:col-span-2")}>
            {control}
          </Field>
        );
      })}
    </div>
  );
}

/** Generic create/edit dialog driven by field definitions. */
export function RecordFormDialog({
  open,
  onClose,
  title,
  description,
  fields,
  initial,
  onSubmit,
  submitLabel = "Save",
  size = "lg",
  extra,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  fields: FieldDef[];
  initial: FormValues;
  onSubmit: (values: FormValues) => Promise<void>;
  submitLabel?: string;
  size?: "md" | "lg" | "xl";
  extra?: ReactNode;
}) {
  const { toast } = useFeedback();
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit() {
    const e = validateForm(fields, values);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.warning("Please check the form", Object.values(e)[0]);
      return;
    }
    setBusy(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      toast.error("Could not save", err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size={size}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            <Save /> {submitLabel}
          </Button>
        </>
      }
    >
      <FormFields
        fields={fields}
        values={values}
        errors={errors}
        idPrefix="rf"
        onChange={(k, v) => {
          setValues((x) => ({ ...x, [k]: v }));
          if (errors[k]) setErrors((x) => ({ ...x, [k]: "" }));
        }}
      />
      {extra}
    </Dialog>
  );
}

/** Form values (strings) merged with typed fields → record input. Field keys are validated by the form definitions. */
export function formRecord<T>(values: FormValues, typed: Partial<T>): T {
  return { ...values, ...typed } as unknown as T;
}

export function toStringValues(obj: object, keys: string[]): FormValues {
  const out: FormValues = {};
  const rec = obj as Record<string, unknown>;
  for (const k of keys) {
    const v = rec[k];
    out[k] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
