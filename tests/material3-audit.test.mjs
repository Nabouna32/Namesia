import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const registry = JSON.parse(await readFile(new URL("../docs/design/material3-audit.json", import.meta.url), "utf8"));
const sourceVerifier = await readFile(new URL("../scripts/verify-design-sources.mjs", import.meta.url), "utf8");
const auditGuide = await readFile(new URL("../docs/design/MATERIAL-3-AUDIT.md", import.meta.url), "utf8");
const auditTemplate = await readFile(new URL("../docs/design/COMPONENT-AUDIT-TEMPLATE.md", import.meta.url), "utf8");
const fidelityPipeline = await readFile(new URL("../docs/design/MATERIAL-3-FIDELITY-PIPELINE.md", import.meta.url), "utf8");
const motionRipple = await readFile(new URL("../docs/design/material3/MOTION-RIPPLE.md", import.meta.url), "utf8");
const motionSolver = await readFile(new URL("../lib/material3-motion.mjs", import.meta.url), "utf8");
const motionHook = await readFile(new URL("../components/material3/useMotionSpring.ts", import.meta.url), "utf8");
const switchComponent = await readFile(new URL("../components/material3/Switch.tsx", import.meta.url), "utf8");
const rippleHook = await readFile(new URL("../components/material3/useRipple.tsx", import.meta.url), "utf8");
const ciWorkflow = await readFile(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");

const expectedComponents = [
  "AlertDialog", "Button", "Card", "Checkbox", "Switch", "IconButton", "IconToggleButton", "SearchBar", "TextField",
  "FilterChip", "InputChip", "ListItem", "Snackbar", "TopAppBar", "NavigationBar", "NavigationRail"
];

test("le registre d’audit couvre chaque composant M3 réellement disponible", async () => {
  assert.equal(registry.schemaVersion, 1);
  assert.ok(registry.recordedAt && registry.updatedAt);
  assert.match(registry.framework.revision, /^[0-9a-f]{40}$/);
  assert.equal(registry.framework.version, "1.5.0");
  assert.ok(registry.framework.sourceRoot.includes(registry.framework.revision));
  assert.ok(sourceVerifier.includes(registry.framework.revision));
  assert.equal(registry.components.length, expectedComponents.length);
  assert.match(auditGuide, new RegExp("Le registre couvre les " + expectedComponents.length + " composants présents"));
  assert.deepEqual(registry.components.map(({ name }) => name).sort(), [...expectedComponents].sort());

  const ids = registry.components.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length, "Chaque composant doit avoir un identifiant unique.");

  for (const component of registry.components) {
    assert.ok(component.implementationFiles.length > 0, component.name + " doit pointer vers son implémentation.");
    assert.ok(component.androidxSources.length > 0, component.name + " doit citer ses sources AndroidX.");
    assert.ok(component.nextAudit.length > 0, component.name + " doit expliciter sa prochaine vérification.");
    assert.ok(registry.auditStatuses.includes(component.auditStatus), component.name + " a un statut inconnu.");
    assert.ok(Object.hasOwn(component, "auditDocument"), component.name + " doit déclarer sa fiche détaillée.");

    for (const path of component.implementationFiles) {
      await readFile(new URL("../" + path, import.meta.url), "utf8");
    }
    for (const path of component.existingChecks) {
      await readFile(new URL("../" + path, import.meta.url), "utf8");
    }
    for (const path of component.e2eChecks) {
      await readFile(new URL("../" + path, import.meta.url), "utf8");
    }
    if (component.auditDocument) {
      await readFile(new URL("../" + component.auditDocument, import.meta.url), "utf8");
    }
    for (const path of component.androidxSources) {
      const file = path.split("/").at(-1);
      assert.ok(sourceVerifier.includes(file), component.name + " : source AndroidX non contrôlée par le vérificateur : " + file);
    }
    if (component.auditStatus === "conforme") {
      assert.ok(component.auditDocument && component.lastAuditAt && component.proofSha && component.visualEvidence?.length > 0,
        component.name + " ne peut pas être conforme sans date, SHA et preuves visuelles.");
    }
  }
});

test("le registre suit les fondations transversales qui conditionnent tous les composants", async () => {
  const expectedFoundations = [
    "typography", "color-scheme", "shapes", "elevation", "motion-ripple",
    "text-links", "iconography", "accessibility", "adaptive-layout"
  ];
  const ids = registry.foundations.map(({ id }) => id);
  for (const id of expectedFoundations) assert.ok(ids.includes(id), "Fondation absente : " + id);

  for (const foundation of registry.foundations) {
    assert.ok(foundation.implementationFiles.length > 0, foundation.name + " doit pointer vers son implémentation.");
    assert.ok(foundation.nextAudit.length > 0, foundation.name + " doit expliciter sa prochaine vérification.");
    assert.ok(registry.auditStatuses.includes(foundation.auditStatus), foundation.name + " a un statut inconnu.");
    assert.ok(Object.hasOwn(foundation, "auditDocument"), foundation.name + " doit déclarer sa fiche détaillée.");
    for (const path of foundation.implementationFiles) {
      await readFile(new URL("../" + path, import.meta.url), "utf8");
    }
    for (const path of foundation.existingChecks) {
      await readFile(new URL("../" + path, import.meta.url), "utf8");
    }
    if (foundation.auditDocument) {
      await readFile(new URL("../" + foundation.auditDocument, import.meta.url), "utf8");
    }
    for (const path of foundation.androidxSources) {
      const file = path.split("/").at(-1);
      assert.ok(sourceVerifier.includes(file), foundation.name + " : source AndroidX non contrôlée : " + file);
    }
    for (const source of foundation.otherSources ?? []) {
      if (source.revision) assert.match(source.revision, /^[0-9a-f]{40}$/);
      if (source.url) assert.match(source.url, /^https:\/\//);
    }
  }
});

test("le port Web applique les ressorts AndroidX et conserve l’état d’interaction", () => {
  assert.match(motionSolver, /fastSpatial: Object\.freeze\(\{ dampingRatio: 0\.9, stiffness: 1400, mass: 1 \}\)/);
  assert.match(motionSolver, /fastEffects: Object\.freeze\(\{ dampingRatio: 1, stiffness: 3800, mass: 1 \}\)/);
  assert.match(motionHook, /solveMotionSpring/);
  assert.match(motionHook, /prefers-reduced-motion/);
  assert.match(switchComponent, /motionSpecs\.fastSpatial/);
  assert.match(switchComponent, /pressed \? 28/);
  assert.match(rippleHook, /return \{ rippleLayer, rippleHandlers, pressed \}/);
  assert.match(rippleHook, /keyboardKeys\.includes\(event\.code\)/);
  assert.match(rippleHook, /defaultKeyboardKeys = \["Enter", "Space"\]/);
  assert.match(rippleHook, /"--ripple-x": bounded \? .* : "50%"/);
});

test("aucune conformité n’est attribuée sans preuve et le protocole impose une revue visuelle", () => {
  for (const heading of ["## 2. Chaîne obligatoire avant toute implémentation", "## 4. Matrice d'états et interactions", "## 5. Contrat spécifique au mouvement et au ripple", "## 6. Preuves visuelles et revue humaine", "## 7. Audit du site entier", "## 8. Critère de conformité"]) {
    assert.ok(fidelityPipeline.includes(heading), "La procédure de fidélité doit contenir : " + heading);
  }
  assert.match(fidelityPipeline, /Une CI verte prouve uniquement/);
  assert.match(fidelityPipeline, /Procédure d'inspection des artefacts/);
  assert.match(fidelityPipeline, /Distinguer le nombre de fichiers extraits du nombre de captures réellement examinées/);
  assert.match(fidelityPipeline, /planche-contact sert au tri, pas à valider les détails fins/);
  assert.match(motionRipple, /FastSpatial \| 0\.9 \| 1400/);
  assert.match(motionRipple, /FastEffects \| 1\.0 \| 3800/);
  assert.match(motionRipple, /SnapSpec/);
  assert.match(motionRipple, /StandardMotionTokens\.kt/);
  assert.match(fidelityPipeline, /ne doit pas être présentée comme une reproduction exacte du spring Compose/);
  for (const item of [...registry.components, ...registry.foundations]) {
    if (item.auditStatus === "conforme") {
      assert.ok(item.auditDocument && item.lastAuditAt && item.proofSha && item.visualEvidence?.length > 0);
    }
  }
  assert.match(auditGuide, /Une CI réussie qui ne contient pas la capture d'un état ne valide pas cet état/);
  assert.match(auditGuide, /Chaque mois/);
  assert.match(auditGuide, /Chaque trimestre/);
  assert.ok(ciWorkflow.includes('cron: "17 8 1 * *"'));
  for (const heading of ["## 1. Sources primaires", "## 2. Contrat AndroidX relevé", "## 3. Port Web Namesia", "## 4. Comparaison et écarts", "## 5. Preuves visuelles", "## 6. Conclusion"]) {
    assert.ok(auditTemplate.includes(heading), "La fiche d'audit doit contenir : " + heading);
  }
});
