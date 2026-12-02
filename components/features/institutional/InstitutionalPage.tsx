import styles from "./InstitutionalPage.module.css";

export type InstitutionalPageField = {
  label: string;
  value: string;
  href?: string;
};

export type InstitutionalPageSection = {
  title: string;
  fields: readonly InstitutionalPageField[];
};

type Props = {
  title: string;
  subtitle?: string;
  introduction?: string;
  sections: readonly InstitutionalPageSection[];
  publishedAt: string;
};

function formatPublishedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(date);
}

export function InstitutionalPage({
  title,
  subtitle,
  introduction,
  sections,
  publishedAt
}: Props) {
  const formattedDate = formatPublishedAt(publishedAt);

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Namesia · Informations officielles</p>
          <h1>{title}</h1>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
          {introduction ? <p className={styles.introduction}>{introduction}</p> : null}
        </header>

        <div className={styles.sections}>
          {sections.filter((section) => section.fields.length > 0).map((section) => (
            <section className={styles.section} key={section.title}>
              <h2>{section.title}</h2>
              <dl className={styles.fields}>
                {section.fields.map((field) => (
                  <div className={styles.field} key={field.label}>
                    <dt>{field.label}</dt>
                    <dd>
                      {field.href
                        ? <a href={field.href}>{field.value}</a>
                        : <span>{field.value}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        {formattedDate ? (
          <p className={styles.publishedAt}>Informations publiées le {formattedDate}.</p>
        ) : null}
      </div>
    </main>
  );
}
