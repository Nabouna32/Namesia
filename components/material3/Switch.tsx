"use client";

import type { ChangeEvent } from "react";
import { useRef } from "react";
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
  const { rippleLayer, rippleHandlers } = useRipple([" "], "span", 0, 0, false, 20, thumbRef);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.currentTarget.checked);
  }

  return (
    <span className={`${styles.root} ${checked ? styles.checked : ""}`} {...(disabled ? {} : rippleHandlers)}>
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
        <span className={styles.thumb} ref={thumbRef}>
          {!disabled ? rippleLayer : null}
        </span>
      </span>
    </span>
  );
}
