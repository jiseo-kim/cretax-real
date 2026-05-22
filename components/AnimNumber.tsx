"use client";

import { useEffect, useRef, useState } from "react";

interface AnimNumberProps {
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number; // ms
  className?: string;
  formatter?: (v: number) => string;
}

export default function AnimNumber({
  value,
  suffix = "",
  prefix = "",
  duration = 300,
  className = "",
  formatter,
}: AnimNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const startRef = useRef(value);
  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startValue = startRef.current;
    const endValue = value;

    if (startValue === endValue) return;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    startTimeRef.current = null;

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);

      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startValue + (endValue - startValue) * eased);
      setDisplayValue(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        startRef.current = endValue;
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  const formattedValue = formatter
    ? formatter(displayValue)
    : displayValue.toLocaleString();

  return (
    <span
      className={`tabular-nums ${className}`}
      aria-live="polite"
      aria-atomic="true"
    >
      {prefix}
      {formattedValue}
      {suffix}
    </span>
  );
}
