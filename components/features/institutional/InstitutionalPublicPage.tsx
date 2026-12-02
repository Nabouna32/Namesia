import type { PublishedInstitutionalContent } from "@/lib/institutional-public-content";
import styles from "./InstitutionalPublicPage.module.css";

export type InstitutionalPublicSection = {
  title: string;
  value: string;
};

export function InstitutionalPublicPage({
  title,
  description,
  result,
  sections
}: {
  title: string;
  description: string;
  result: PublishedInstitutionalContent;
  sections: InstitutionalPublicSection[];
}) {
  const visibleSections = result.status === "published"
    ? sections.filter((section) => section.value.trim().length > 0)
    : [];

  const pageUnavailable = result.status === "unavailable";
  const hasPublishedContent = result.status === "published" && visibleSections.length > 0;

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <p className={styles.kicker}>Informations institutionnelles</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>

      {!hasPublishedContent ? (
        <section className={styles.status} role="status">
          <h2>{pageUnavailable ? "Page temporairement indisponible" : "Page en préparation"}</h2>
          <p>
            {pageUnavailable
              ? "Le contenu vérifié n'est pas disponible pour le moment. Réessayez ultérieurement."
              : "Les informations seront publiées après vérification par l'éditeur. Aucun renseignement provisoire ou exemple n'est affiché."}
          </p>
        </section>
      ) : (
        <div className={styles.sections}>
          {visibleSections.map((section) => (
            <section className={styles.section} key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.value}</p>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
