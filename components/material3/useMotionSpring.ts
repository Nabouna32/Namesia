"use client";

import { useEffect, useRef, useState } from "react";
import { solveMotionSpring, type MotionSpringSpec } from "@/lib/material3-motion.mjs";

type SpringState = {
  value: number;
  velocity: number;
};

const VALUE_THRESHOLD = 0.01;
const VELOCITY_THRESHOLD = VALUE_THRESHOLD * 62.5;

export function useMotionSpring(target: number, spec: MotionSpringSpec, snap = false) {
  const [value, setValue] = useState(target);
  const motion = useRef<SpringState>({ value: target, velocity: 0 });

  useEffect(() => {
    const settle = () => {
      motion.current = { value: target, velocity: 0 };
      setValue(target);
    };

    if (snap) {
      settle();
      return;
    }

    const current = motion.current;
    if (Math.abs(current.value - target) <= VALUE_THRESHOLD && Math.abs(current.velocity) <= VELOCITY_THRESHOLD) {
      settle();
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      settle();
      return;
    }

    const startValue = current.value;
    const startVelocity = current.velocity;
    let startTime: number | null = null;
    let frame = 0;
    let active = true;

    const finish = () => {
      active = false;
      motion.current = { value: target, velocity: 0 };
      setValue(target);
    };

    const tick = (now: number) => {
      if (!active) return;

      if (startTime === null) startTime = now;
      const next = solveMotionSpring(startValue, target, startVelocity, (now - startTime) / 1000, spec);
      motion.current = next;
      setValue(next.value);

      if (Math.abs(next.value - target) <= VALUE_THRESHOLD && Math.abs(next.velocity) <= VELOCITY_THRESHOLD) {
        finish();
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        cancelAnimationFrame(frame);
        finish();
      }
    };

    reducedMotion.addEventListener("change", handleReducedMotionChange);
    frame = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      reducedMotion.removeEventListener("change", handleReducedMotionChange);
    };
  }, [target, spec.dampingRatio, spec.stiffness, spec.mass, snap]);

  return snap ? target : value;
}
