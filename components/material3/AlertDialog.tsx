"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./AlertDialog.module.css";

type Props = {
  open: boolean;
  onDismissRequest: () => void;
  confirmButton: ReactNode;
  dismissButton?: ReactNode;
  icon?: ReactNode;
  title?: ReactNode;
  text?: ReactNode;
};

export function AlertDialog({
  open,
  onDismissRequest,
  confirmButton,
  dismissButton,
  icon,
  title,
  text
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const textId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={title ? titleId : text ? textId : undefined}
      aria-describedby={title && text ? textId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onDismissRequest();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismissRequest();
      }}
    >
      <section className={styles.content}>
        {icon && <div className={styles.icon}>{icon}</div>}
        {title && <h2 id={titleId} className={styles.title}>{title}</h2>}
        {text && <p id={textId} className={styles.description}>{text}</p>}
        <div className={styles.actions}>
          {confirmButton}
          {dismissButton}
        </div>
      </section>
    </dialog>
  );
}
