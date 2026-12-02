"use client";

import Link from "next/link";
import { AlertTriangle, Pencil, Trash2 } from "lucide-react";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { EmptyState } from "@/components/ui/misc";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { evaluateResult } from "@/lib/compliance";
import { useData } from "@/lib/data/data-provider";
import type { MonitoringResult } from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/utils";

export function MonitoringTable({ results, onEdit }: { results: MonitoringResult[]; onEdit?: (r: MonitoringResult) => void }) {
  const { data, remove } = useData();
  const { can } = useAuth();
  const { confirm, toast } = useFeedback();
  if (!results.length) return <EmptyState title="No monitoring results" description="Record effluent laboratory results to check them against the permit standards." />;
  return (
    <TableWrap>
      <Table>
        <THead>
          <TR>
            <TH>Sampled</TH>
            <TH>Permit</TH>
            <TH>Results</TH>
            <TH>Check</TH>
            <TH className="text-right">Actions</TH>
          </TR>
        </THead>
        <TBody>
          {[...results]
            .sort((a, b) => b.sampleDate.localeCompare(a.sampleDate))
            .map((r) => {
              const permit = data.env_permits.find((p) => p.id === r.permitId);
              const checks = evaluateResult(r, permit);
              const ex = checks.filter((c) => c.exceeds);
              return (
                <TR key={r.id}>
                  <TD className="whitespace-nowrap">
                    {formatDate(r.sampleDate)}
                    {r.resultsDate ? <p className="text-xs text-slate-500">results {formatDate(r.resultsDate)}</p> : null}
                  </TD>
                  <TD>
                    {permit?.permitNo ?? "—"} <SampleBadge show={!!r.isSample} />
                    <p className="text-xs text-slate-500">{r.laboratory}</p>
                  </TD>
                  <TD className="max-w-md text-xs">
                    {checks
                      .filter((c) => c.value !== null)
                      .map((c) => (
                        <span key={c.parameter} className={c.exceeds ? "font-semibold text-red-600" : ""}>
                          {c.parameter} {formatNumber(c.value)} {c.unit}
                          {"; "}
                        </span>
                      ))}
                  </TD>
                  <TD>
                    {ex.length ? (
                      <div>
                        <Badge variant="danger">
                          <AlertTriangle className="size-3" /> {ex.length} exceed
                        </Badge>
                        {r.incidentId ? (
                          <Link href="/pco?tab=incidents" className="mt-0.5 block text-xs text-brand-700 hover:underline">
                            24-hour report opened
                          </Link>
                        ) : null}
                      </div>
                    ) : (
                      <Badge variant="success">Within standards</Badge>
                    )}
                  </TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-1">
                      {can("edit") && onEdit ? (
                        <Button size="iconSm" variant="ghost" onClick={() => onEdit(r)} aria-label="Edit results">
                          <Pencil />
                        </Button>
                      ) : null}
                      {can("delete") ? (
                        <Button
                          size="iconSm"
                          variant="ghost"
                          className="hover:text-red-600"
                          aria-label="Delete results"
                          onClick={async () => {
                            if (await confirm({ title: "Delete monitoring results?", destructive: true, confirmLabel: "Delete" })) {
                              await remove("monitoring_results", r.id, { audit: "Deleted monitoring results" });
                              toast.success("Results deleted");
                            }
                          }}
                        >
                          <Trash2 />
                        </Button>
                      ) : null}
                    </div>
                  </TD>
                </TR>
              );
            })}
        </TBody>
      </Table>
    </TableWrap>
  );
}

