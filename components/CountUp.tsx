"use client";

import { useEffect, useRef, useState } from "react";

type CountUpProps = {
  className?: string;
  duration?: number;
  suffix?: string;
  value: number;
};

export function CountUp({ className, duration = 720, suffix = "", value }: CountUpProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const previousValue = useRef(0);

  useEffect(() => {
    let animationFrame = 0;
    const startValue = previousValue.current;
    const change = value - startValue;
    const startedAt = performance.now();

    function animate(now: number) {
      const elapsed = now - startedAt;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = Math.round(startValue + change * eased);

      setDisplayValue(nextValue);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
        return;
      }

      previousValue.current = value;
    }

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [duration, value]);

  return (
    <span className={className}>
      {displayValue.toLocaleString()}
      {suffix}
    </span>
  );
}
