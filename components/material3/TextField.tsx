"use client";

import type { ChangeEvent, CSSProperties, HTMLInputTypeAttribute } from "react";
import { useState } from "react";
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
  const activeFocus = focused && !disabled;
  const labelMinimized = activeFocus || value.length > 0;
  const labelProgress = useMotionSpring(labelMinimized ? 1 : 0, motionSpecs.fastSpatial);
  const indicatorProgress = useMotionSpring(activeFocus ? 1 : 0, motionSpecs.fastSpatial);
  const effectsProgress = useMotionSpring(activeFocus ? 1 : 0, motionSpecs.fastEffects);
  const motionStyle = {
    "--text-field-label-progress": labelProgress,
    "--text-field-indicator-width": `${1 + indicatorProgress}px`,
    "--text-field-effects-progress": `${effectsProgress * 100}%`
  } as CSSProperties;
  const containerClassName = [
    styles.container,
    styles[variant],
    multiline ? styles.multiline : "",
    error ? styles.invalid : "",
    disabled ? styles.disabled : ""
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
    "aria-describedby": supportingText ? `${id}-supporting-text` : undefined,
    placeholder: " "
  };

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")} data-variant={variant} data-label-container-surface={labelContainerSurface}>
      <div className={containerClassName} style={motionStyle}>
        {multiline
          ? <textarea {...controlProps} className={styles.control} rows={rows} />
          : <input {...controlProps} className={styles.control} type={type} autoComplete={autoComplete} />}
        <label className={styles.label} htmlFor={id}>{label}</label>
      </div>
      {supportingText && (
        <span
          id={`${id}-supporting-text`}
          className={[styles.supportingText, error ? styles.errorText : ""].filter(Boolean).join(" ")}
          role={error ? "alert" : undefined}
        >
          {supportingText}
        </span>
      )}
    </div>
  );
}
