import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "pv-btn inline-flex items-center justify-center gap-2 rounded-xl font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default: "pv-btn-accent text-accent-fg",
        secondary: "pv-btn-raised text-ink",
        gold: "pv-btn-gold text-gold-fg",
        outline: "pv-btn-raised text-ink",
        ghost: "pv-btn-ghost text-muted",
        danger: "pv-btn-danger text-accent-fg",
      },
      size: {
        default: "h-11 px-4 text-[15px]",
        md: "h-11 px-4 text-[15px]",
        lg: "h-12 px-5 text-[15px]",
        sm: "h-9 px-3 text-sm",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> &
    VariantProps<typeof buttonVariants> & { asChild?: boolean }
>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />;
});
Button.displayName = "Button";
