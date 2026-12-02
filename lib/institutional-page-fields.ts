import type { InstitutionalPageField } from "@/components/features/institutional/InstitutionalPage";

export function institutionalField(
  label: string,
  value: string,
  href?: string
): InstitutionalPageField | null {
  return value ? { label, value, href } : null;
}

export function compactInstitutionalFields(
  ...fields: Array<InstitutionalPageField | null>
): InstitutionalPageField[] {
  return fields.filter((field): field is InstitutionalPageField => field !== null);
}

export function emailHref(value: string) {
  return value ? `mailto:${value}` : undefined;
}

export function phoneHref(value: string) {
  const number = value.replace(/[^+\\d]/g, "");
  return number ? `tel:${number}` : undefined;
}
