import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset", {
  variants: {
    variant: {
      neutral: "bg-mute-bg text-mute ring-transparent",
      brand: "bg-info-bg text-info ring-transparent",
      success: "bg-ok-bg text-ok ring-transparent",
      warning: "bg-warn-bg text-warn ring-gold-400",
      danger: "bg-bad-bg text-bad ring-transparent",
      gold: "bg-gold-400 text-brand-700 ring-transparent",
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
