import type { ReactNode } from "react";
import styles from "./ListItem.module.css";

type ListItemProps = {
  headline: ReactNode;
  overlineContent?: ReactNode;
  supportingContent?: ReactNode;
  leadingContent?: ReactNode;
  trailingContent?: ReactNode;
  disabled?: boolean;
  className?: string;
};

export function ListItem({
  headline,
  overlineContent,
  supportingContent,
  leadingContent,
  trailingContent,
  disabled = false,
  className
}: ListItemProps) {
  const hasOverline = overlineContent !== undefined && overlineContent !== null;
  const hasSupporting = supportingContent !== undefined && supportingContent !== null;
  const lineCount = hasOverline && hasSupporting ? "three" : hasSupporting || hasOverline ? "two" : "one";

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      data-lines={lineCount}
      data-disabled={disabled ? "true" : undefined}
    >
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
    </div>
  );
}
