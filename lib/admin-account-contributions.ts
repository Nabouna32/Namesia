export type AdminAccountComment = {
  id: string;
  nameId: string;
  slug: string;
  displayName: string;
  body: string;
  status: "pending" | "published" | "rejected";
  createdAt: string;
  updatedAt: string;
  moderatedAt: string | null;
};

export type AdminAccountRating = {
  id: string;
  nameId: string;
  slug: string;
  displayName: string;
  rating: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminAccountContributions = {
  accountExists: boolean;
  totalComments: number;
  totalRatings: number;
  comments: AdminAccountComment[];
  ratings: AdminAccountRating[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isDate(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

export function parseAdminAccountContributions(value: unknown): AdminAccountContributions {
  if (!isRecord(value)) {
    throw new Error("Les contributions du compte sont invalides.");
  }

  const accountExists = value.accountExists;
  const totalComments = value.totalComments;
  const totalRatings = value.totalRatings;

  if (
    typeof accountExists !== "boolean" ||
    !isCount(totalComments) ||
    !isCount(totalRatings) ||
    !Array.isArray(value.comments) ||
    !Array.isArray(value.ratings)
  ) {
    throw new Error("Les contributions du compte sont invalides.");
  }

  const comments = value.comments.map((item): AdminAccountComment => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.nameId !== "string" ||
      typeof item.slug !== "string" ||
      typeof item.displayName !== "string" ||
      typeof item.body !== "string" ||
      (item.status !== "pending" && item.status !== "published" && item.status !== "rejected") ||
      !isDate(item.createdAt) ||
      !isDate(item.updatedAt) ||
      (item.moderatedAt !== null && !isDate(item.moderatedAt))
    ) {
      throw new Error("Un commentaire du compte contient des données invalides.");
    }

    return {
      id: item.id,
      nameId: item.nameId,
      slug: item.slug,
      displayName: item.displayName,
      body: item.body,
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      moderatedAt: item.moderatedAt
    };
  });

  const ratings = value.ratings.map((item): AdminAccountRating => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.nameId !== "string" ||
      typeof item.slug !== "string" ||
      typeof item.displayName !== "string" ||
      typeof item.rating !== "number" ||
      !Number.isSafeInteger(item.rating) ||
      item.rating < 1 ||
      item.rating > 5 ||
      !isDate(item.createdAt) ||
      !isDate(item.updatedAt)
    ) {
      throw new Error("Une note du compte contient des données invalides.");
    }

    return {
      id: item.id,
      nameId: item.nameId,
      slug: item.slug,
      displayName: item.displayName,
      rating: item.rating,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    };
  });

  if (
    comments.length > 50 ||
    ratings.length > 50 ||
    comments.length > totalComments ||
    ratings.length > totalRatings
  ) {
    throw new Error("La pagination des contributions est incohérente.");
  }

  return {
    accountExists,
    totalComments,
    totalRatings,
    comments,
    ratings
  };
}
