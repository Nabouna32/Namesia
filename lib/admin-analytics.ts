export type TopFavoritedName = {
  name: string;
  slug: string;
  count: number;
};

export type TopRatedName = {
  name: string;
  slug: string;
  averageRating: number;
  ratingCount: number;
};

export type AdminActivityTrendPoint = {
  date: string;
  newUsers: number;
  favorites: number;
  ratings: number;
  comments: number;
};

export type AdminCatalogueHealth = {
  totalNames: number;
  publishedProfiles: number;
  draftProfiles: number;
  archivedProfiles: number;
  namesWithoutPublishedProfile: number;
  namesWithoutAnyProfile: number;
};

export type AdminAnalytics = {
  catalogueHealth: AdminCatalogueHealth;
  activityTrend: AdminActivityTrendPoint[];
  publishedNames: number;
  registeredUsers: number;
  usersLast30Days: number;
  favoritesTotal: number;
  favoritesLast30Days: number;
  historyEnabledAccounts: number;
  historyEntries: number;
  ratingsTotal: number;
  ratingsLast30Days: number;
  averageRating: number;
  publishedComments: number;
  pendingComments: number;
  rejectedComments: number;
  commentsLast30Days: number;
  pendingReports: number;
  topFavoritedNames: TopFavoritedName[];
  topRatedNames: TopRatedName[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readCount(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`La métrique « ${key} » est invalide.`);
  }
  return value;
}

function readAverageRating(record: Record<string, unknown>): number {
  const value = record.averageRating;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 5) {
    throw new Error("La moyenne des notes est invalide.");
  }
  return value;
}

function readTopFavoritedNames(value: unknown): TopFavoritedName[] {
  if (!Array.isArray(value)) {
    throw new Error("Le classement des favoris est invalide.");
  }

  return value.map((entry) => {
    if (!isRecord(entry) || typeof entry.name !== "string" || typeof entry.slug !== "string") {
      throw new Error("Une entrée du classement des favoris est invalide.");
    }
    const count = entry.count;
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Le nombre de favoris du classement est invalide.");
    }
    return { name: entry.name, slug: entry.slug, count };
  });
}

function readTopRatedNames(value: unknown): TopRatedName[] {
  if (!Array.isArray(value)) {
    throw new Error("Le classement des notes est invalide.");
  }

  return value.map((entry) => {
    if (!isRecord(entry) || typeof entry.name !== "string" || typeof entry.slug !== "string") {
      throw new Error("Une entrée du classement des notes est invalide.");
    }
    const averageRating = entry.averageRating;
    const ratingCount = entry.ratingCount;
    if (typeof averageRating !== "number" || !Number.isFinite(averageRating) || averageRating < 0 || averageRating > 5) {
      throw new Error("La moyenne d'une entrée du classement est invalide.");
    }
    if (typeof ratingCount !== "number" || !Number.isSafeInteger(ratingCount) || ratingCount < 3) {
      throw new Error("Le nombre de notes d'une entrée du classement est invalide.");
    }
    return { name: entry.name, slug: entry.slug, averageRating, ratingCount };
  });
}

function readCatalogueHealth(value: unknown): AdminCatalogueHealth {
  if (!isRecord(value)) {
    throw new Error("Les indicateurs de santé du catalogue sont invalides.");
  }

  return {
    totalNames: readCount(value, "totalNames"),
    publishedProfiles: readCount(value, "publishedProfiles"),
    draftProfiles: readCount(value, "draftProfiles"),
    archivedProfiles: readCount(value, "archivedProfiles"),
    namesWithoutPublishedProfile: readCount(value, "namesWithoutPublishedProfile"),
    namesWithoutAnyProfile: readCount(value, "namesWithoutAnyProfile")
  };
}

function readActivityTrend(value: unknown): AdminActivityTrendPoint[] {
  if (!Array.isArray(value) || value.length !== 30) {
    throw new Error("La tendance quotidienne doit contenir exactement 30 jours.");
  }

  const points = value.map((entry) => {
    if (!isRecord(entry) || typeof entry.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
      throw new Error("Une date de tendance administrateur est invalide.");
    }

    const date = new Date(`${entry.date}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== entry.date) {
      throw new Error("Une date de tendance administrateur n'existe pas.");
    }

    return {
      date: entry.date,
      newUsers: readCount(entry, "newUsers"),
      favorites: readCount(entry, "favorites"),
      ratings: readCount(entry, "ratings"),
      comments: readCount(entry, "comments")
    };
  });

  for (let index = 1; index < points.length; index += 1) {
    const previousPoint = points[index - 1];
    const currentPoint = points[index];
    if (!previousPoint || !currentPoint) {
      throw new Error("La tendance administrateur contient une journée manquante.");
    }
    const previousDate = new Date(`${previousPoint.date}T00:00:00.000Z`).getTime();
    const currentDate = new Date(`${currentPoint.date}T00:00:00.000Z`).getTime();
    if (currentDate - previousDate !== 86_400_000) {
      throw new Error("La tendance administrateur doit être chronologique et continue.");
    }
  }

  return points;
}

export function parseAdminAnalytics(value: unknown, activityTrendValue: unknown, catalogueHealthValue: unknown): AdminAnalytics {
  if (!isRecord(value)) {
    throw new Error("Les statistiques administrateur sont invalides.");
  }

  return {
    catalogueHealth: readCatalogueHealth(catalogueHealthValue),
    activityTrend: readActivityTrend(activityTrendValue),
    publishedNames: readCount(value, "publishedNames"),
    registeredUsers: readCount(value, "registeredUsers"),
    usersLast30Days: readCount(value, "usersLast30Days"),
    favoritesTotal: readCount(value, "favoritesTotal"),
    favoritesLast30Days: readCount(value, "favoritesLast30Days"),
    historyEnabledAccounts: readCount(value, "historyEnabledAccounts"),
    historyEntries: readCount(value, "historyEntries"),
    ratingsTotal: readCount(value, "ratingsTotal"),
    ratingsLast30Days: readCount(value, "ratingsLast30Days"),
    averageRating: readAverageRating(value),
    publishedComments: readCount(value, "publishedComments"),
    pendingComments: readCount(value, "pendingComments"),
    rejectedComments: readCount(value, "rejectedComments"),
    commentsLast30Days: readCount(value, "commentsLast30Days"),
    pendingReports: readCount(value, "pendingReports"),
    topFavoritedNames: readTopFavoritedNames(value.topFavoritedNames),
    topRatedNames: readTopRatedNames(value.topRatedNames)
  };
}
