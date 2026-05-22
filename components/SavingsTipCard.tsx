"use client";

import type { SavingsTip } from "@/lib/types";

interface SavingsTipCardProps {
  tip: SavingsTip;
  index: number;
}

const priorityStyles = {
  required: {
    badge: "bg-red-50 text-red-700 border border-red-100",
    badgeLabel: "우선 확인",
    border: "border-l-2 border-l-red-400",
  },
  recommended: {
    badge: "bg-gray-100 text-gray-700 border border-gray-200",
    badgeLabel: "검토",
    border: "border-l-2 border-l-gray-300",
  },
  optional: {
    badge: "bg-gray-100 text-gray-600 border border-gray-200",
    badgeLabel: "선택",
    border: "border-l-2 border-l-gray-300",
  },
};

export default function SavingsTipCard({ tip, index }: SavingsTipCardProps) {
  const style = priorityStyles[tip.priority];

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-5 ${style.border}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-gray-400">0{index}</span>
          <h3 className="text-base font-bold text-gray-900">{tip.title}</h3>
        </div>
        <span className={`text-xs font-semibold px-2 py-1 rounded-md ${style.badge}`}>
          {style.badgeLabel}
        </span>
      </div>

      <p className="text-sm text-gray-600 mb-2">{tip.description}</p>

      <p className="text-xs text-gray-400 mb-3">{tip.legalBasis}</p>

      <div className="flex items-center justify-between">
        <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5">
          <span className="text-xs text-gray-500">참고 금액 </span>
          <span className="text-sm font-bold text-gray-900 tabular-nums">
            {tip.estimatedSaving.toLocaleString()}만 원
          </span>
        </div>

        {tip.actionUrl ? (
          <a
            href={tip.actionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-gray-900 underline"
          >
            {tip.actionLabel}
          </a>
        ) : (
          <button className="text-sm font-semibold text-gray-900 underline">
            {tip.actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
