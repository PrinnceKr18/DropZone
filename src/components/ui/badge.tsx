import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider",
  {
    variants: {
      variant: {
        default: "border-transparent bg-secondary text-secondary-foreground",
        new: "border-transparent bg-neon-cyan text-ink",
        og: "border-neon-pink/60 text-neon-pink",
        trending: "border-transparent bg-neon-pink text-ink",
        warning: "border-transparent bg-amber-400 text-ink",
        danger: "border-transparent bg-destructive text-background",
        muted: "border-border text-muted-foreground",
        demo: "border-dashed border-amber-300/70 text-amber-200",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
