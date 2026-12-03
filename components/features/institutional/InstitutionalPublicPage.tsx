import Link from "next/link";
import type { PublicInstitutionalContent, InstitutionalPageKey } from "@/lib/public-institutional-content";
import { INSTITUTIONAL_PUBLIC_PAGES, isInstitutionalPageComplete } from "@/lib/public-institutional-content";
import styles from "./InstitutionalPublicPage.module.css";

export function InstitutionalPublicPage({
  page,
  publication
}: {
  page: InstitutionalPageKey;
  publication: PublicInstitutionalContent | null;
}) {
  const definition = INSTITUTIONAL_PUBLIC_PAGES[page];
  const isPublished = publication !== null && isInstitutionalPageComplete(page, publication.content);

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className={`container catalogue ${styles.content}`}>
        <nav className="breadcrumb" aria-label="Fil d’Ariane">
          <ol>
            <li><Link className="inline-link" href="/">Accueil</Link></li>
            <li aria-current="page">{definition.title}</li>
          </ol>
        </nav>
        <span className="eyebrow">Informations institutionnelles</span>
        <h1>{definition.title}</h1>
        {isPublished && publication ? (
          <>
            {definition.sections.map((section, index) => {
              const sectionId = `institutional-${page}-section-${index}`;
              const fields = section.fields.filter((field) => publication.content[field.key].length > 0);
              if (fields.length === 0) return null;

              return (
                <section className={styles.section} key={section.title} aria-labelledby={sectionId}>
                  <h2 id={sectionId}>{section.title}</h2>
                  <dl className={styles.fields}>
                    {fields.map((field) => (
                      <div className={styles.field} key={field.key}>
                        <dt>{field.label}</dt>
                        <dd>{publication.content[field.key]}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })}
            <p className={styles.publishedAt}>
              Publication mise à jour le{" "}
              <time dateTime={publication.publishedAt}>
                {new Date(publication.publishedAt).toLocaleDateString("fr-FR", { dateStyle: "long" })}
              </time>
            </p>
          </>
        ) : (
          <section className={styles.pending} aria-labelledby={`institutional-${page}-pending`}>
            <h2 id={`institutional-${page}-pending`}>Cette page n’est pas encore publiée</h2>
            <p>Les informations seront affichées après vérification et publication explicite par l’administration.</p>
          </section>
        )}
      </div>
    </main>
  );
}
