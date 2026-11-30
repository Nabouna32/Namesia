"use client";

import { useState, type CSSProperties, type ChangeEvent, type HTMLInputTypeAttribute } from "react";
import { motionSpecs } from "@/lib/material3-motion.mjs";
import { useMotionSpring } from "./useMotionSpring";
import styles from "./TextField.module.css";

export type TextFieldVariant = "filled" | "outlined";

type TextFieldProps = {
  id: string;
  label: string;
  variant: TextFieldVariant;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  type?: HTMLInputTypeAttribute;
  name?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  multiline?: boolean;
  rows?: number;
  spellCheck?: boolean;
  maxLength?: number;
  supportingText?: string;
  error?: boolean;
  className?: string;
  labelContainerSurface?: "surface" | "surface-container-low";
};

export function TextField({
  id,
  label,
  variant,
  value,
  onChange,
  type = "text",
  name,
  autoComplete,
  required = false,
  disabled = false,
  readOnly = false,
  multiline = false,
  rows,
  spellCheck,
  maxLength,
  supportingText,
  error = false,
  className,
  labelContainerSurface = "surface"
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const focusTarget = focused && !disabled ? 1 : 0;
  const labelTarget = focusTarget === 1 || value.length > 0 ? 1 : 0;
  const labelProgress = useMotionSpring(labelTarget, motionSpecs.fastSpatial, disabled);
  const focusProgress = useMotionSpring(focusTarget, motionSpecs.fastEffects);
  const errorTarget = error ? 1 : 0;
  const errorProgress = useMotionSpring(errorTarget, motionSpecs.fastEffects);
  const disabledTarget = disabled ? 1 : 0;
  const disabledProgress = useMotionSpring(disabledTarget, motionSpecs.fastEffects);
  const indicatorProgress = useMotionSpring(focusTarget, motionSpecs.fastSpatial);
  const motionStyle = {
    "--label-progress": String(labelProgress),
    "--focus-progress": `${focusProgress * 100}%`,
    "--error-progress": `${errorProgress * 100}%`,
    "--disabled-progress": `${disabledProgress * 100}%`,
    "--indicator-expansion": `${indicatorProgress}px`
  } as CSSProperties;
  const containerClassName = [
    styles.container,
    styles[variant],
    multiline ? styles.multiline : ""
  ].filter(Boolean).join(" ");
  const controlProps = {
    id,
    name,
    value,
    onChange,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    required,
    disabled,
    readOnly,
    spellCheck,
    maxLength,
    "aria-invalid": error || undefined,
    "aria-describedby": supportingText ? `${id}-supporting-text` : undefined
  };

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")} style={motionStyle} data-variant={variant} data-label-container-surface={labelContainerSurface}>
      <div className={containerClassName}>
        {multiline
          ? <textarea {...controlProps} className={styles.control} rows={rows} />
          : <input {...controlProps} className={styles.control} type={type} autoComplete={autoComplete} />}
        <label className={styles.label} htmlFor={id}>{label}</label>
      </div>
      {supportingText && (
        <span
          id={`${id}-supporting-text`}
          className={styles.supportingText}
          role={error ? "alert" : undefined}
        >
          {supportingText}
        </span>
      )}
    </div>
  );
}
