import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset", {
  variants: {
    variant: {
      neutral: "bg-slate-100 text-slate-700 ring-slate-200",
      brand: "bg-brand-50 text-brand-800 ring-brand-200",
      success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      warning: "bg-amber-50 text-amber-800 ring-amber-200",
      danger: "bg-red-50 text-red-700 ring-red-200",
      gold: "bg-gold-100 text-gold-700 ring-gold-300",
      sample: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200 uppercase tracking-wide text-[10px]",
    },
  },
  defaultVariants: { variant: "neutral" },
});

export function Badge({ className, variant, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export function SampleBadge({ show = true, className }: { show?: boolean; className?: string }) {
  if (!show) return null;
  return (
    <Badge variant="sample" className={className} title="Demonstration record — not an actual PSU record">
      Sample
    </Badge>
  );
}
