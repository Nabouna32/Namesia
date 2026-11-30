"use client";

import type { ReactNode } from "react";
import { useRipple } from "./useRipple";
import styles from "./IconButton.module.css";

type Props = {
  children: ReactNode;
  label: string;
  disabled?: boolean;
  className?: string;
  onClick: () => void;
};

export function IconButton({ children, label, disabled = false, className, onClick }: Props) {
  const { rippleLayer, rippleHandlers } = useRipple(["Enter", "Space"], "span", 4, 4);

  return (
    <button
      className={[styles.button, className].filter(Boolean).join(" ")}
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      {...rippleHandlers}
    >
      {rippleLayer}
      <span className={styles.content}>{children}</span>
    </button>
  );
}
