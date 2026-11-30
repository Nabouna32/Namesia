"use client";

import type { ChangeEvent } from "react";
import { useRef } from "react";
import { motionSpecs } from "@/lib/material3-motion.mjs";
import { useMotionSpring } from "./useMotionSpring";
import { useRipple } from "./useRipple";
import styles from "./Switch.module.css";

type Props = {
  checked: boolean;
  disabled: boolean;
  labelledBy: string;
  describedBy: string;
  onChange: (checked: boolean) => void;
};

export function Switch({ checked, disabled, labelledBy, describedBy, onChange }: Props) {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const { rippleLayer, rippleHandlers, pressed } = useRipple(["Space"], "span", 0, 0, false, 20, thumbRef);
  const thumbSize = useMotionSpring(pressed ? 28 : checked ? 24 : 16, motionSpecs.fastSpatial, pressed);
  const thumbOffset = useMotionSpring(pressed ? (checked ? 22 : 2) : checked ? 24 : 8, motionSpecs.fastSpatial, pressed);
  const thumbTop = (32 - thumbSize) / 2;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.currentTarget.checked);
  }

  return (
    <span className={`${styles.root} ${checked ? styles.checked : ""} ${pressed ? styles.pressed : ""}`} {...(disabled ? {} : rippleHandlers)}>
      <input
        className={styles.input}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onChange={handleChange}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} ref={thumbRef} style={{ top: thumbTop, left: thumbOffset, width: thumbSize, height: thumbSize }}>
          {!disabled ? rippleLayer : null}
        </span>
      </span>
    </span>
  );
}
