import { Button } from "@/components/material3/Button";
import { NamesiaLogo } from "@/components/brand/NamesiaLogo";

export default function NotFound() {
  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container not-found">
        <NamesiaLogo variant="icon" height={56} className="not-found-logo" />
        <span className="eyebrow">Erreur 404</span>
        <h1>Cette page est<br /><em>introuvable.</em></h1>
        <p>Cette adresse ne mène à aucune page disponible. Vérifiez le lien ou reprenez votre exploration.</p>
        <div>
          <Button href="/prenoms">Explorer les prénoms</Button>
          {" "}
          <Button href="/" variant="text">Retour à l’accueil</Button>
        </div>
      </div>
    </main>
  );
}
