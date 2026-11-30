"use client";

import { Icon } from "@/components/material3/Icon";
import { useRipple } from "./useRipple";
import styles from "./InputChip.module.css";

type Props = {
  label: string;
  selected: boolean;
  onRemove: () => void;
};

export function InputChip({ label, selected, onRemove }: Props) {
  const { rippleLayer, rippleHandlers } = useRipple(["Enter", "Space"], "span", 0, 8);

  return (
    <button
      className={styles.chip}
      type="button"
      aria-label={`Retirer ${label} de la sélection`}
      data-selected={selected}
      aria-pressed={selected}
      onClick={onRemove}
      {...rippleHandlers}
    >
      {rippleLayer}
      <span>{label}</span>
      <Icon name="close" size={18} />
    </button>
  );
}
