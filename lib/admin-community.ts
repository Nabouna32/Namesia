export type PendingComment = {
  id: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  slug: string;
};

export type PendingReport = {
  id: string;
  reason: "spam" | "harassment" | "inappropriate" | "misinformation" | "other";
  details: string | null;
  createdAt: string;
  comment: {
    id: string;
    body: string;
    name: string;
    slug: string;
  };
};

export type CommunityQueue = {
  pendingComments: PendingComment[];
  pendingReports: PendingReport[];
  commentCount: number;
  reportCount: number;
  commentsOffset: number;
  reportsOffset: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Le champ « ${key} » est invalide.`);
  }
  return value;
}

function readDate(record: Record<string, unknown>, key: string): string {
  const value = readString(record, key);
  if (!Number.isFinite(Date.parse(value))) {
    throw new Error(`La date « ${key} » est invalide.`);
  }
  return value;
}

function readCount(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Le compteur « ${key} » est invalide.`);
  }
  return value;
}

function readPendingComments(value: unknown): PendingComment[] {
  if (!Array.isArray(value)) {
    throw new Error("La file des commentaires est invalide.");
  }

  return value.map((entry) => {
    if (!isRecord(entry)) {
      throw new Error("Une entrée de commentaire est invalide.");
    }
    return {
      id: readString(entry, "id"),
      body: readString(entry, "body"),
      createdAt: readDate(entry, "createdAt"),
      updatedAt: readDate(entry, "updatedAt"),
      name: readString(entry, "name"),
      slug: readString(entry, "slug")
    };
  });
}

function readPendingReports(value: unknown): PendingReport[] {
  if (!Array.isArray(value)) {
    throw new Error("La file des signalements est invalide.");
  }

  return value.map((entry) => {
    if (!isRecord(entry) || !isRecord(entry.comment)) {
      throw new Error("Une entrée de signalement est invalide.");
    }
    const reason = entry.reason;
    if (
      reason !== "spam" &&
      reason !== "harassment" &&
      reason !== "inappropriate" &&
      reason !== "misinformation" &&
      reason !== "other"
    ) {
      throw new Error("Le motif d'un signalement est invalide.");
    }
    if (entry.details !== null && typeof entry.details !== "string") {
      throw new Error("Le détail d'un signalement est invalide.");
    }

    return {
      id: readString(entry, "id"),
      reason,
      details: entry.details,
      createdAt: readDate(entry, "createdAt"),
      comment: {
        id: readString(entry.comment, "id"),
        body: readString(entry.comment, "body"),
        name: readString(entry.comment, "name"),
        slug: readString(entry.comment, "slug")
      }
    };
  });
}

export function parseCommunityQueue(value: unknown): CommunityQueue {
  if (!isRecord(value)) {
    throw new Error("La réponse de modération est invalide.");
  }

  return {
    pendingComments: readPendingComments(value.pendingComments),
    pendingReports: readPendingReports(value.pendingReports),
    commentCount: readCount(value, "commentCount"),
    reportCount: readCount(value, "reportCount"),
    commentsOffset: readCount(value, "commentsOffset"),
    reportsOffset: readCount(value, "reportsOffset")
  };
}
