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
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="14"
          fill={darkSurface ? "#1A4D41" : "#123C32"}
        />
        <path
          d="M17 45C17 28.984 29.984 16 46 16C46 32.016 33.016 45 17 45Z"
          fill="#4E9B70"
          fillOpacity="0.25"
          stroke="#4E9B70"
          strokeWidth="2.5"
        />
        <path
          d="M21 41L40 22"
          stroke="#F7F9F7"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="21" cy="41" r="3.5" fill="#F7F9F7" />
        <circle cx="31" cy="31" r="3" fill="#4E9B70" />
        <circle cx="41" cy="21" r="3.5" fill="#F7F9F7" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div
            className={cn(
              "text-sm font-semibold tracking-tight",
              darkSurface ? "text-[#F7F9F7]" : "text-[#142A36]"
            )}
          >
            AgriTrace Intelligence
          </div>
          <div
            className={cn(
              "text-[11px] font-medium tracking-wide",
              darkSurface ? "text-[#A7C4B9]" : "text-[#4E9B70]"
            )}
          >
            Supply Chain &amp; Geospatial Platform
          </div>
        </div>
      )}
    </div>
  );
}
