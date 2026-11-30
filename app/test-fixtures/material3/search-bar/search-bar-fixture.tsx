"use client";

import { useState } from "react";
import { SearchBar } from "@/components/material3/SearchBar";
import { Button } from "@/components/material3/Button";

export function Material3SearchBarFixture() {
  const [query, setQuery] = useState("");

  return (
    <main id="contenu" className="page-main">
      <div className="container">
        <span className="eyebrow">Diagnostic Material 3</span>
        <h1>SearchBar</h1>
        <p className="page-intro">
          Champ replié : focus, saisie, effacement, clavier et adaptation responsive.
        </p>
        <SearchBar
          id="material3-search-query"
          label="Rechercher un prénom"
          placeholder="Ex. Alice"
          value={query}
          onChange={setQuery}
        />
        <p role="status" data-testid="search-query">{query || "Aucune recherche"}</p>
        <Button variant="text" onClick={() => setQuery("Alice")}>
          Remplir le champ
        </Button>
        <Button variant="outlined">Bouton suivant</Button>
      </div>
    </main>
  );
}
