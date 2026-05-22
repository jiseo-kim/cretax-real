"use client";

import type { Platform } from "@/lib/types";
import { PLATFORM_INFO } from "@/lib/types";

interface PlatformSelectorProps {
  selected: Platform[];
  onToggle: (platform: Platform) => void;
  excludeOther?: boolean;
}

const PLATFORMS: Platform[] = ["youtube", "soop", "chzzk", "instagram", "x", "other"];

export default function PlatformSelector({
  selected,
  onToggle,
  excludeOther = false,
}: PlatformSelectorProps) {
  const platforms = excludeOther
    ? PLATFORMS.filter((p) => p !== "other")
    : PLATFORMS;

  return (
    <div className="grid grid-cols-2 gap-3">
      {platforms.map((platform) => {
        const info = PLATFORM_INFO[platform];
        const isSelected = selected.includes(platform);

        return (
          <button
            key={platform}
            onClick={() => onToggle(platform)}
            aria-pressed={isSelected}
            aria-label={`${info.label} 선택${isSelected ? " (선택됨)" : ""}`}
            className={`
              relative flex flex-col items-start justify-center
              p-4 rounded-lg border min-h-[96px] text-left
              transition-all duration-150 ease-in-out
              active:scale-[0.98]
              ${
                isSelected
                  ? "border-gray-900 bg-gray-50"
                  : "border-gray-200 bg-white hover:border-gray-400"
              }
            `}
          >
            {/* 선택 체크 뱃지 */}
            {isSelected && (
              <span
                className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-white"
                aria-hidden="true"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </span>
            )}

            {/* 플랫폼 이름 */}
            <span
              className={`text-base font-semibold ${
                isSelected ? "text-gray-900" : "text-gray-700"
              }`}
            >
              {info.label}
            </span>
            <span className="mt-1 text-xs text-gray-400">수익 발생 플랫폼</span>
          </button>
        );
      })}
    </div>
  );
}
