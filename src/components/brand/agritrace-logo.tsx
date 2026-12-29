import React from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  compact?: boolean;
  darkSurface?: boolean;
}

export function AgriTraceLogo({
  className,
  compact = false,
  darkSurface = false,
}: LogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs",
          darkSurface
            ? "bg-gradient-to-br from-[#1C5749] to-[#123C32] ring-1 ring-white/20"
            : "bg-gradient-to-br from-[#123C32] to-[#142A36] ring-1 ring-[#123C32]/15"
        )}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M15 47C15 29.327 29.327 15 47 15C47 32.673 32.673 47 15 47Z"
            fill="#4E9B70"
            fillOpacity="0.28"
            stroke="#65BC8B"
            strokeWidth="3.2"
          />
          <path
            d="M20 42L41 21"
            stroke="#F7F9F7"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="20" cy="42" r="4" fill="#F7F9F7" />
          <circle cx="31" cy="31" r="3.4" fill="#65BC8B" />
          <circle cx="42" cy="20" r="4" fill="#F7F9F7" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div
            className={cn(
              "font-display text-[14px] font-semibold tracking-tight",
              darkSurface ? "text-white" : "text-[#142A36]"
            )}
          >
            AgriTrace{" "}
            <span className={darkSurface ? "text-[#7ED0A0]" : "text-[#4E9B70]"}>
              Intelligence
            </span>
          </div>
          <div
            className={cn(
              "text-[10px] font-medium uppercase tracking-[0.09em]",
              darkSurface ? "text-[#9DC3B5]" : "text-[#5E7682]"
            )}
          >
            Supply Chain OS
          </div>
        </div>
      )}
    </div>
  );
}
