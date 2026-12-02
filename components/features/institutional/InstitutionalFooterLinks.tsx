import Link from "next/link";
import { getPublicInstitutionalContent } from "@/lib/institutional-public-content";
import styles from "./InstitutionalFooterLinks.module.css";

export async function InstitutionalFooterLinks() {
  const published = await getPublicInstitutionalContent();
  if (!published) return null;

  return (
    <nav className={styles.links} aria-label="Informations institutionnelles">
      <Link href="/a-propos">À propos</Link>
      <Link href="/mentions-legales">Mentions légales</Link>
      <Link href="/confidentialite">Confidentialité</Link>
    </nav>
  );
}
