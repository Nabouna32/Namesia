"use client";

import type { ReactNode } from "react";
import { useRipple } from "./useRipple";
import styles from "./IconButton.module.css";

type Props = {
  children: ReactNode;
  label: string;
  checked: boolean;
  disabled?: boolean;
  className?: string;
  onCheckedChange: (checked: boolean) => void;
};

export function IconToggleButton({
  children,
  label,
  checked,
  disabled = false,
  className,
  onCheckedChange
}: Props) {
  const { rippleLayer, rippleHandlers } = useRipple(["Enter", "Space"], "span", 4, 4);

  return (
    <button
      className={[
        styles.button,
        checked ? styles.selected : undefined,
        className
      ].filter(Boolean).join(" ")}
      type="button"
      aria-label={label}
      aria-pressed={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      {...rippleHandlers}
    >
      {rippleLayer}
      <span className={styles.content}>{children}</span>
    </button>
  );
}
