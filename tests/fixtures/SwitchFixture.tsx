"use client";

import { useState } from "react";
import { Switch } from "@/components/material3/Switch";

export function SwitchFixture() {
  const [enabled, setEnabled] = useState(false);
  const [selected, setSelected] = useState(true);
  const [disabledSelected, setDisabledSelected] = useState(true);

  return (
    <main className="page-main container">
      <h1>Fixture de test — Switch Material 3</h1>
      <p>États interactifs et désactivés du composant partagé.</p>
      <div style={{ display: "grid", gap: "16px", width: "100%", maxWidth: "480px", minWidth: 0, boxSizing: "border-box" }}>
        <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px", padding: "10px 16px", width: "100%", minWidth: 0, boxSizing: "border-box" }}>
          <span style={{ display: "grid", gap: "4px", minWidth: 0, flex: "1 1 0", overflowWrap: "anywhere" }}>
            <span id="switch-enabled-title">Inscriptions</span>
            <span id="switch-enabled-description">Autorise les nouveaux comptes.</span>
          </span>
          <Switch checked={enabled} disabled={false} labelledBy="switch-enabled-title" describedBy="switch-enabled-description" onChange={setEnabled} />
        </label>
        <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px", padding: "10px 16px" }}>
          <span style={{ display: "grid", gap: "4px" }}>
            <span id="switch-selected-title">État activé</span>
            <span id="switch-selected-description">Exemple sélectionné et interactif.</span>
          </span>
          <Switch checked={selected} disabled={false} labelledBy="switch-selected-title" describedBy="switch-selected-description" onChange={setSelected} />
        </label>
        <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px", padding: "10px 16px" }}>
          <span style={{ display: "grid", gap: "4px" }}>
            <span id="switch-disabled-title">Désactivé, éteint</span>
            <span id="switch-disabled-description">Exemple non interactif.</span>
          </span>
          <Switch checked={false} disabled labelledBy="switch-disabled-title" describedBy="switch-disabled-description" onChange={() => setEnabled(false)} />
        </label>
        <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", minHeight: "72px", padding: "10px 16px" }}>
          <span style={{ display: "grid", gap: "4px" }}>
            <span id="switch-disabled-selected-title">Désactivé, allumé</span>
            <span id="switch-disabled-selected-description">Exemple sélectionné non interactif.</span>
          </span>
          <Switch checked={disabledSelected} disabled labelledBy="switch-disabled-selected-title" describedBy="switch-disabled-selected-description" onChange={setDisabledSelected} />
        </label>
      </div>
    </main>
  );
}
