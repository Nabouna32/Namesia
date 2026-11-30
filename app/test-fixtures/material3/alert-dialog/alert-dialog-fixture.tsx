"use client";

import { useState } from "react";
import { AlertDialog } from "@/components/material3/AlertDialog";
import { Button } from "@/components/material3/Button";

export function Material3AlertDialogFixture() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState("Aucune action");

  return (
    <main id="contenu" className="page-main">
      <div className="container">
        <span className="eyebrow">Diagnostic Material 3</span>
        <h1>AlertDialog</h1>
        <p className="page-intro">
          Dialogue modal natif : focus, fermeture, actions, dimensions et thèmes.
        </p>
        <Button variant="outlined" onClick={() => setOpen(true)}>
          Ouvrir le dialogue
        </Button>
        <p role="status" data-testid="dialog-result">{result}</p>
        <AlertDialog
          open={open}
          title="Supprimer le compte ?"
          text="Cette action est irréversible. Les favoris et les autres données associées à ce compte seront supprimés."
          confirmButton={
            <Button variant="text" onClick={() => {
              setResult("Action confirmée");
              setOpen(false);
            }}>Supprimer</Button>
          }
          dismissButton={
            <Button variant="text" onClick={() => {
              setResult("Action annulée");
              setOpen(false);
            }}>Annuler</Button>
          }
          onDismissRequest={() => {
            setResult("Action annulée");
            setOpen(false);
          }}
        />
      </div>
    </main>
  );
}
