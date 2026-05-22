"use client";

import { useState } from "react";
import type { ExpenseItem } from "@/lib/types";

const DEFAULT_EXPENSES: ExpenseItem[] = [
  { id: "camera", label: "카메라·촬영 장비", amount: 150, checked: false, category: "equipment" },
  { id: "editpc", label: "편집 PC·모니터", amount: 200, checked: false, category: "equipment" },
  { id: "software", label: "편집 소프트웨어", amount: 30, checked: false, category: "software" },
  { id: "studio", label: "스튜디오 임차료", amount: 120, checked: false, category: "space" },
  { id: "costume", label: "의상 (방송 전용)", amount: 50, checked: false, category: "other" },
  { id: "outsource", label: "외주 편집비", amount: 100, checked: false, category: "outsource" },
];

interface ExpenseChecklistProps {
  onChange?: (totalExpense: number, items: ExpenseItem[]) => void;
}

export default function ExpenseChecklist({ onChange }: ExpenseChecklistProps) {
  const [items, setItems] = useState<ExpenseItem[]>(DEFAULT_EXPENSES);
  const [customLabel, setCustomLabel] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);

  const toggle = (id: string) => {
    const updated = items.map((item) =>
      item.id === id ? { ...item, checked: !item.checked } : item
    );
    setItems(updated);
    const total = updated
      .filter((i) => i.checked)
      .reduce((sum, i) => sum + i.amount, 0);
    onChange?.(total, updated);
  };

  const updateAmount = (id: string, amount: number) => {
    const updated = items.map((item) =>
      item.id === id ? { ...item, amount } : item
    );
    setItems(updated);
    const total = updated
      .filter((i) => i.checked)
      .reduce((sum, i) => sum + i.amount, 0);
    onChange?.(total, updated);
  };

  const addCustom = () => {
    if (!customLabel || !customAmount) return;
    const newItem: ExpenseItem = {
      id: `custom_${Date.now()}`,
      label: customLabel,
      amount: parseInt(customAmount, 10) || 0,
      checked: true,
      category: "other",
    };
    const updated = [...items, newItem];
    setItems(updated);
    setCustomLabel("");
    setCustomAmount("");
    setShowCustomInput(false);
    const total = updated
      .filter((i) => i.checked)
      .reduce((sum, i) => sum + i.amount, 0);
    onChange?.(total, updated);
  };

  const totalExpense = items
    .filter((i) => i.checked)
    .reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
            item.checked ? "border-gray-900 bg-gray-50" : "border-gray-200 bg-white"
          }`}
        >
          <button
            onClick={() => toggle(item.id)}
            aria-checked={item.checked}
            aria-label={`${item.label} ${item.checked ? "선택 해제" : "선택"}`}
            role="checkbox"
            className={`
              w-6 h-6 rounded-md border-2 flex-shrink-0 flex items-center justify-center
              transition-colors
              ${item.checked ? "bg-gray-900 border-gray-900" : "border-gray-300 bg-white"}
            `}
          >
            {item.checked && (
              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>

          <span className={`flex-1 text-sm ${item.checked ? "text-gray-900 font-medium" : "text-gray-600"}`}>
            {item.label}
          </span>

          <div className="flex items-center gap-1">
            <input
              type="number"
              value={item.amount}
              onChange={(e) => updateAmount(item.id, parseInt(e.target.value, 10) || 0)}
              disabled={!item.checked}
              className="w-20 text-right text-sm font-semibold tabular-nums border border-gray-200 rounded-lg px-2 py-1 disabled:text-gray-300 focus:border-gray-900 focus:outline-none"
            />
            <span className="text-xs text-gray-500 whitespace-nowrap">만 원</span>
          </div>
        </div>
      ))}

      {/* 직접 입력 */}
      {showCustomInput ? (
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            placeholder="항목명"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:border-gray-900 focus:outline-none"
          />
          <input
            type="number"
            placeholder="금액"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            className="w-24 text-sm border border-gray-200 rounded-lg px-3 py-2 tabular-nums focus:border-gray-900 focus:outline-none"
          />
          <button
            onClick={addCustom}
            className="px-3 py-2 bg-gray-900 text-white text-sm rounded-lg font-semibold"
          >
            추가
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowCustomInput(true)}
          className="w-full py-3 border border-dashed border-gray-200 rounded-lg text-sm text-gray-400 hover:border-gray-400 transition-colors"
        >
          직접 입력
        </button>
      )}

      {/* 합계 */}
      <div className="flex justify-between items-center pt-3 border-t border-gray-200">
        <span className="text-sm font-semibold text-gray-600">실제 경비 합계</span>
        <span className="text-lg font-bold tabular-nums">
          {totalExpense.toLocaleString()}만 원
        </span>
      </div>
    </div>
  );
}
