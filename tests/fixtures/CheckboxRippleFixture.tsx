"use client";

import { useState } from "react";
import { Checkbox } from "@/components/material3/Checkbox";

export function CheckboxRippleFixture() {
  const [checked, setChecked] = useState(false);

  return (
    <main className="page-main container">
      <h1>Fixture de test — Checkbox Material 3</h1>
      <p>Surface isolée pour vérifier le ripple autonome du composant partagé.</p>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "24px" }}>
        <label style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <Checkbox checked={checked} disabled={false} onChange={setChecked} />
          <span>Checkbox interactive</span>
        </label>
        <label style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <Checkbox checked disabled={false} onChange={() => undefined} />
          <span>Checkbox sélectionnée</span>
        </label>
        <label style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <Checkbox checked={false} disabled onChange={() => undefined} />
          <span>Checkbox désactivée</span>
        </label>
      </div>
    </main>
  );
}
