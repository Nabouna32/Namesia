import type { NameGender } from "@/lib/names";
import styles from "./GenderLabel.module.css";

type Props = {
  gender: NameGender;
  className?: string;
};

export function GenderLabel({ gender, className }: Props) {
  return (
    <span className={className ? `${styles.label} ${className}` : styles.label}>
      {gender}
    </span>
  );
}
