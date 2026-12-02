import type { InstitutionalSettingsDraft } from "@/lib/institutional-settings.mjs";

export type PublishedInstitutionalContent =
  | { status: "published"; content: InstitutionalSettingsDraft }
  | { status: "unpublished" }
  | { status: "unavailable" };

export function getPublishedInstitutionalContent(): Promise<PublishedInstitutionalContent>;
