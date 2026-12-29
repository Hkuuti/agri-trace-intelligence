import * as React from "react";
import { cn } from "@/lib/utils";

const fieldControlClass =
  "flex h-10 w-full rounded-xl border border-[#C7D4CC] bg-gradient-to-b from-[#F9FBF9] to-white px-3.5 py-2 text-[13px] text-[#142A36] shadow-[inset_0_2px_4px_rgba(20,42,54,0.045),0_1px_0_rgba(255,255,255,0.9)] transition-all placeholder:text-[#7F939D] hover:border-[#A9BDB0] focus-visible:border-[#123C32] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4E9B70]/18 disabled:cursor-not-allowed disabled:bg-[#F3F6F4]";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldControlClass, className)} {...props} />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn(fieldControlClass, className)} {...props}>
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
      "flex min-h-[88px] w-full rounded-xl border border-[#C7D4CC] bg-gradient-to-b from-[#F9FBF9] to-white px-3.5 py-2.5 text-[13px] text-[#142A36] shadow-[inset_0_2px_4px_rgba(20,42,54,0.045),0_1px_0_rgba(255,255,255,0.9)] transition-all placeholder:text-[#7F939D] hover:border-[#A9BDB0] focus-visible:border-[#123C32] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4E9B70]/18",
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
    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#455A64]">
      {children}
      {required && <span className="ml-0.5 text-red-600">*</span>}
    </label>
  );
}
