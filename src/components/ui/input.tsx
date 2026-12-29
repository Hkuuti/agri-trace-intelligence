import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-lg border border-[#CFDAD2] bg-white px-3 py-1.5 text-sm text-[#142A36] placeholder:text-[#788C96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E9B70] disabled:cursor-not-allowed disabled:bg-[#F7F9F7]",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-lg border border-[#CFDAD2] bg-white px-3 py-1.5 text-sm text-[#142A36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E9B70] disabled:cursor-not-allowed disabled:bg-[#F7F9F7]",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[84px] w-full rounded-lg border border-[#CFDAD2] bg-white px-3 py-2 text-sm text-[#142A36] placeholder:text-[#788C96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E9B70]",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function FieldLabel({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="mb-1 block text-xs font-medium text-[#142A36]">
      {children}
      {required && <span className="ml-0.5 text-red-600">*</span>}
    </label>
  );
}
