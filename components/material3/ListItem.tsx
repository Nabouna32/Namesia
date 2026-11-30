"use client";

import type { ReactNode } from "react";
import { useRipple } from "./useRipple";
import styles from "./ListItem.module.css";

type ListItemProps = {
  as?: "div" | "label";
  interactive?: boolean;
  headline: ReactNode;
  overlineContent?: ReactNode;
  supportingContent?: ReactNode;
  leadingContent?: ReactNode;
  trailingContent?: ReactNode;
  disabled?: boolean;
  className?: string;
};

export function ListItem({
  as = "div",
  interactive = false,
  headline,
  overlineContent,
  supportingContent,
  leadingContent,
  trailingContent,
  disabled = false,
  className
}: ListItemProps) {
  if (interactive && as !== "label") {
    throw new Error("Un ListItem interactif doit être rendu comme label pour conserver la sémantique du contrôle natif.");
  }

  const Root = as;
  const { rippleLayer, rippleHandlers } = useRipple(["Space"], "span", 0, 0, true, 20);
  const hasOverline = overlineContent !== undefined && overlineContent !== null;
  const hasSupporting = supportingContent !== undefined && supportingContent !== null;
  const lineCount = hasOverline && hasSupporting ? "three" : hasSupporting || hasOverline ? "two" : "one";
  const rootClassName = [
    styles.root,
    interactive && !disabled ? styles.interactive : "",
    className
  ].filter(Boolean).join(" ");

  return (
    <Root
      className={rootClassName}
      data-lines={lineCount}
      data-disabled={disabled ? "true" : undefined}
      {...(interactive && !disabled ? rippleHandlers : {})}
    >
      {interactive && !disabled ? rippleLayer : null}
      {leadingContent !== undefined && leadingContent !== null && (
        <span className={styles.leading}>{leadingContent}</span>
      )}
      <span className={styles.content}>
        {hasOverline && <span className={styles.overline}>{overlineContent}</span>}
        <span className={styles.headline}>{headline}</span>
        {hasSupporting && <span className={styles.supporting}>{supportingContent}</span>}
      </span>
      {trailingContent !== undefined && trailingContent !== null && (
        <span className={styles.trailing}>{trailingContent}</span>
      )}
    </Root>
  );
}
