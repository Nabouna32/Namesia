export type AdminAccount = {
  id: string;
  email: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  status: "active" | "suspended";
  isAdmin: boolean;
  commentsCount: number;
  ratingsCount: number;
};

export type AdminAccountsResult = {
  total: number;
  accounts: AdminAccount[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === "number" && value >= 0;
}

export function parseAdminAccounts(value: unknown): AdminAccountsResult {
  if (!isRecord(value) || !isCount(value.total) || !Array.isArray(value.accounts)) {
    throw new Error("La liste des comptes est invalide.");
  }

  const accounts = value.accounts.map((account): AdminAccount => {
    if (
      !isRecord(account) ||
      typeof account.id !== "string" ||
      (account.email !== null && typeof account.email !== "string") ||
      typeof account.createdAt !== "string" ||
      (account.lastSignInAt !== null && typeof account.lastSignInAt !== "string") ||
      (account.status !== "active" && account.status !== "suspended") ||
      typeof account.isAdmin !== "boolean" ||
      !isCount(account.commentsCount) ||
      !isCount(account.ratingsCount) ||
      Number.isNaN(Date.parse(account.createdAt)) ||
      (account.lastSignInAt !== null && Number.isNaN(Date.parse(account.lastSignInAt)))
    ) {
      throw new Error("Une fiche de compte contient des données invalides.");
    }

    return {
      id: account.id,
      email: account.email,
      createdAt: account.createdAt,
      lastSignInAt: account.lastSignInAt,
      status: account.status,
      isAdmin: account.isAdmin,
      commentsCount: account.commentsCount,
      ratingsCount: account.ratingsCount
    };
  });

  if (accounts.length > 100 || accounts.length > value.total) {
    throw new Error("La pagination des comptes est incohérente.");
  }

  return { total: value.total, accounts };
}
