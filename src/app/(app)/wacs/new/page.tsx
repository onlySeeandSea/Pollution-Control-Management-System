"use client";

import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { WacsStudyForm } from "@/components/wacs/wacs-form";
import { EmptyState } from "@/components/ui/misc";
import { useAuth } from "@/lib/auth/auth-provider";

export default function NewWacsPage() {
  const { can } = useAuth();
  return (
    <div>
      <PageHeader
        title="New WACS study"
        description="Digital version of the standardized Waste Analysis and Characterization Study form."
        breadcrumbs={[{ label: "WACS Management", href: "/wacs" }, { label: "New study" }]}
      />
      {can("create") ? (
        <WacsStudyForm />
      ) : (
        <EmptyState
          title="You do not have permission to create records"
          action={
            <Link href="/wacs" className="text-sm font-medium text-brand-700 hover:underline">
              Back to WACS
            </Link>
          }
        />
      )}
    </div>
  );
}
