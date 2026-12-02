"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { WacsStudyForm } from "@/components/wacs/wacs-form";
import { SampleBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/misc";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";

export default function EditWacsPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useData();
  const { can } = useAuth();
  const study = data.wacs_studies.find((s) => s.id === id);
  if (!study || !can("edit"))
    return (
      <EmptyState
        title={!study ? "Study not found" : "You do not have permission to edit records"}
        action={
          <Link href="/wacs" className="text-sm font-medium text-brand-700 hover:underline">
            Back to WACS
          </Link>
        }
      />
    );
  return (
    <div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            Edit: {study.title} <SampleBadge show={!!study.isSample} />
          </span>
        }
        breadcrumbs={[{ label: "WACS Management", href: "/wacs" }, { label: study.title, href: `/wacs/${study.id}` }, { label: "Edit" }]}
      />
      <WacsStudyForm key={study.id} study={study} entries={data.wacs_entries.filter((e) => e.studyId === study.id)} />
    </div>
  );
}
