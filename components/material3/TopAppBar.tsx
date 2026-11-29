import Link from "next/link";
import { Button } from "@/components/material3/Button";
import { NamesiaLogo } from "@/components/brand/NamesiaLogo";

export function TopAppBar() {
  return (
    <header className="top-app-bar">
      <div className="top-app-bar-inner">
        <Link className="brand" href="/" aria-label="Accueil Namesia">
          <NamesiaLogo className="brand-logo" height={40} />
        </Link>
        <span className="top-app-bar-caption">Le sens derrière chaque prénom</span>
        <Button href="/compte" variant="outlined" className="top-app-bar-account">Mon compte</Button>
      </div>
    </header>
  );
}
