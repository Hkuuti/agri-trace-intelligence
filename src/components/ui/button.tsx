import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E9B70] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985] cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[#123C32] text-[#F7F9F7] hover:bg-[#0D2E26] shadow-[0_1px_2px_rgba(18,60,50,0.28),inset_0_1px_0_rgba(255,255,255,0.12)]",
        accent:
          "bg-[#4E9B70] text-white hover:bg-[#41855F] shadow-[0_1px_2px_rgba(78,155,112,0.32),inset_0_1px_0_rgba(255,255,255,0.18)]",
        navy:
          "bg-[#142A36] text-[#F7F9F7] hover:bg-[#0E1E27] shadow-[0_1px_2px_rgba(20,42,54,0.3),inset_0_1px_0_rgba(255,255,255,0.1)]",
        outline:
          "border border-[#D2DDD5] bg-white text-[#142A36] hover:bg-[#F1F5F2] hover:border-[#B9C9BE] shadow-[0_1px_2px_rgba(20,42,54,0.03)]",
        ghost: "text-[#354B57] hover:bg-[#E9EEEA] hover:text-[#142A36]",
        destructive:
          "bg-red-700 text-white hover:bg-red-800 shadow-[0_1px_2px_rgba(185,28,28,0.25)]",
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-lg",
        md: "h-9 px-4 text-xs sm:text-[13px]",
        lg: "h-11 px-5 text-sm rounded-xl",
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
