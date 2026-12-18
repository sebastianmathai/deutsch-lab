// shadcn/ui Button, adapted for DeutschLab (MIT)
import type { ComponentProps } from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const styles = cva(
  "btn inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:opacity-50",
  {
    variants: {
      variant: { default: "primary", outline: "outlineBtn", ghost: "ghost" },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  asChild,
  variant,
  className,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof styles> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(styles({ variant }), className)} {...props} />;
}
