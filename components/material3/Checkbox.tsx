"use client";

import type { ChangeEvent } from "react";
import { useRipple } from "./useRipple";
import styles from "./Checkbox.module.css";

type Props = {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  ripple?: boolean;
};

export function Checkbox({ checked, disabled, onChange, ripple = true }: Props) {
  const { rippleLayer, rippleHandlers } = useRipple(["Space"], "span", 0, 0, false, 20);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.currentTarget.checked);
  }

  return (
    <span className={styles.root} {...(disabled || !ripple ? {} : rippleHandlers)}>
      {ripple && !disabled ? rippleLayer : null}
      <input
        className={styles.input}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={handleChange}
      />
      <span className={styles.indicator} aria-hidden="true" />
    </span>
  );
}
