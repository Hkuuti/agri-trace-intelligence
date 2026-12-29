import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E9B70] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:translate-y-[1.5px] cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-b from-[#174A3E] to-[#123C32] text-[#F7F9F7] border border-[#1E5C4E] border-b-[3px] border-b-[#081F1A] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-4px_rgba(18,60,50,0.42)] hover:brightness-110 active:border-b",
        accent:
          "bg-gradient-to-b from-[#58AC7D] to-[#468E65] text-white border border-[#6CC090] border-b-[3px] border-b-[#2B5E41] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_18px_-4px_rgba(78,155,112,0.48)] hover:brightness-105 active:border-b",
        navy:
          "bg-gradient-to-b from-[#1A3544] to-[#122631] text-[#F7F9F7] border border-[#274B5E] border-b-[3px] border-b-[#09141A] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_16px_-4px_rgba(20,42,54,0.45)] hover:brightness-110 active:border-b",
        outline:
          "border border-[#C9D6CD] border-b-[2.5px] border-b-[#B0C1B6] bg-gradient-to-b from-white to-[#F7FAF8] text-[#142A36] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_3px_8px_-3px_rgba(20,42,54,0.1)] hover:border-[#9EB4A5] hover:to-[#EEF3EF] active:border-b",
        ghost:
          "text-[#354B57] hover:bg-[#E9EEEA] hover:text-[#142A36]",
        destructive:
          "bg-gradient-to-b from-red-600 to-red-700 text-white border border-red-500 border-b-[3px] border-b-red-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_16px_-4px_rgba(185,28,28,0.35)] hover:brightness-105 active:border-b",
      },
      size: {
        sm: "h-8 px-3.5 text-xs",
        md: "h-9 px-4 text-xs sm:text-[13px]",
        lg: "h-11 px-5 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
