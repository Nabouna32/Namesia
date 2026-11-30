import { notFound } from "next/navigation";
import { Card } from "@/components/material3/Card";
import styles from "./card.module.css";

export const dynamic = "force-dynamic";

export default function CardVariantsFixturePage() {
  if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();

  return (
    <main id="contenu" className="page-main">
      <div className={`container ${styles.page}`}>
        <span className="eyebrow">Diagnostic Material 3</span>
        <h1>Variantes de Card</h1>
        <p className="page-intro">
          Comparaison des trois surfaces AndroidX sur le même fond de page, en Fidelity clair et sombre.
        </p>
        <div className={styles.grid}>
          <Card as="section" variant="filled" interactive={false} className={styles.card} data-testid="filled-card">
            <span className={styles.label}>Filled</span>
            <h2>Surface container highest</h2>
            <p>Conteneur tonal sans contour, pour un regroupement de contenu à faible emphase.</p>
          </Card>
          <Card as="section" variant="elevated" interactive={false} className={styles.card} data-testid="elevated-card">
            <span className={styles.label}>Elevated</span>
            <h2>Surface container low</h2>
            <p>Surface légèrement élevée, séparée par sa tonalité et son ombre.</p>
          </Card>
          <Card as="section" variant="outlined" interactive={false} className={styles.card} data-testid="outlined-card">
            <span className={styles.label}>Outlined</span>
            <h2>Surface et outline variant</h2>
            <p>Surface de base avec contour, sans élévation au repos.</p>
          </Card>
        </div>
      </div>
    </main>
  );
}
