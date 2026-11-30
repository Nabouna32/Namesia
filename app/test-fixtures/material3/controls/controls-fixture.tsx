"use client";

import { useState } from "react";
import { Card } from "@/components/material3/Card";
import { Switch } from "@/components/material3/Switch";
import { TextField } from "@/components/material3/TextField";
import styles from "./controls-fixture.module.css";

function rejectDisabledChange() {
  throw new Error("Un contrôle désactivé ne doit pas émettre de changement.");
}

export function Material3ControlsFixture() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [filledValue, setFilledValue] = useState("");
  const [outlinedValue, setOutlinedValue] = useState("");
  const [errorValue, setErrorValue] = useState("adresse-invalide");
  const [multilineValue, setMultilineValue] = useState("");

  return (
    <main id="contenu" className="page-main">
      <div className={`container ${styles.page}`}>
        <span className="eyebrow">Diagnostic Material 3</span>
        <h1>Switch et TextField</h1>
        <p className="page-intro">
          États réels des composants AndroidX portés sur le Web : thèmes, focus, saisie,
          erreur, désactivation et mouvement.
        </p>

        <div className={styles.grid}>
          <Card as="section" variant="outlined" interactive={false} className={styles.card} data-testid="switch-fixture">
            <h2>Switch</h2>
            <div className={styles.switchRow}>
              <span className={styles.switchCopy}>
                <span id="notifications-label">Activer les notifications</span>
                <span id="notifications-description">Recevoir les alertes de suivi</span>
              </span>
              <Switch
                checked={notificationsEnabled}
                disabled={false}
                labelledBy="notifications-label"
                describedBy="notifications-description"
                onChange={setNotificationsEnabled}
              />
            </div>
            <div className={styles.switchRow}>
              <span className={styles.switchCopy}>
                <span id="disabled-off-label">Préférence désactivée</span>
                <span id="disabled-off-description">État unchecked et disabled</span>
              </span>
              <Switch
                checked={false}
                disabled
                labelledBy="disabled-off-label"
                describedBy="disabled-off-description"
                onChange={rejectDisabledChange}
              />
            </div>
            <div className={styles.switchRow}>
              <span className={styles.switchCopy}>
                <span id="disabled-on-label">Préférence verrouillée</span>
                <span id="disabled-on-description">État checked et disabled</span>
              </span>
              <Switch
                checked
                disabled
                labelledBy="disabled-on-label"
                describedBy="disabled-on-description"
                onChange={rejectDisabledChange}
              />
            </div>
          </Card>

          <Card as="section" variant="outlined" interactive={false} className={styles.card} data-testid="textfield-fixture">
            <h2>TextField</h2>
            <div className={styles.fields}>
              <TextField
                id="filled-name"
                label="Nom du prénom"
                variant="filled"
                value={filledValue}
                onChange={(event) => setFilledValue(event.currentTarget.value)}
              />
              <TextField
                id="outlined-email"
                label="Adresse e-mail"
                variant="outlined"
                value={outlinedValue}
                onChange={(event) => setOutlinedValue(event.currentTarget.value)}
                supportingText="Utilisée pour la connexion au compte."
              />
              <TextField
                id="outlined-error"
                label="Adresse invalide"
                variant="outlined"
                value={errorValue}
                onChange={(event) => setErrorValue(event.currentTarget.value)}
                error
                supportingText="Saisissez une adresse e-mail valide."
              />
              <TextField
                id="outlined-disabled"
                label="Champ désactivé"
                variant="outlined"
                value="Valeur non modifiable"
                onChange={rejectDisabledChange}
                supportingText="Champ indisponible."
                disabled
              />
              <TextField
                id="outlined-multiline"
                label="Description"
                variant="outlined"
                value={multilineValue}
                onChange={(event) => setMultilineValue(event.currentTarget.value)}
                multiline
                rows={3}
                supportingText="Champ multiligne."
              />
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
