export type PersonalDataPage<T> = {
  data: T[] | null;
  error: unknown;
  count?: number | null;
};

export type PersonalDataPageLoader<T> = (
  start: number,
  end: number,
  includeExactCount: boolean
) => PromiseLike<PersonalDataPage<T>>;

export async function readAllPersonalDataPages<T>(
  loadPage: PersonalDataPageLoader<T>,
  pageSize = 500
): Promise<T[]> {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
    throw new RangeError("La taille de page doit être un entier strictement positif.");
  }

  const rows: T[] = [];
  let total = 0;
  let offset = 0;

  while (true) {
    const { data, error, count } = await loadPage(
      offset,
      offset + pageSize - 1,
      offset === 0
    );

    if (error) throw error;
    if (data === null) {
      throw new Error("Une page de l’export personnel ne contient aucune donnée exploitable.");
    }

    if (offset === 0) {
      if (count === undefined || count === null) {
        throw new Error("Supabase n’a pas retourné le compte exact des données personnelles.");
      }
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error("Le compte des données personnelles retourné par Supabase est invalide.");
      }
      total = count;
      if (data.length > total) {
        throw new Error("La première page dépasse le compte exact des données personnelles.");
      }
    }

    if (data.length === 0 && offset < total) {
      throw new Error("La pagination de l’export personnel s’est interrompue avant la fin des données.");
    }
    if (offset + data.length > total) {
      throw new Error("Les pages de l’export personnel dépassent le compte exact Supabase.");
    }

    rows.push(...data);
    offset += data.length;

    if (offset >= total) return rows;
  }
}
