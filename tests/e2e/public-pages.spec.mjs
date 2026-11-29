import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = [
  { name: "accueil", path: "/" },
  { name: "catalogue", path: "/prenoms" },
  { name: "tendances", path: "/tendances" },
  { name: "fiche-alice", path: "/prenoms/alice" }
];

const responsiveViewports = [
  { name: "mobile-etroit", width: 320, height: 740 },
  { name: "mobile", width: 390, height: 844 },
  { name: "medium-minimum", width: 600, height: 900 },
  { name: "tablette", width: 768, height: 1024 },
  { name: "hauteur-compacte", width: 768, height: 420 },
  { name: "expanded", width: 840, height: 900 },
  { name: "bureau-large", width: 1280, height: 900 }
];

async function captureFullPageWithoutNavigationBar(page, path) {
  const styleTag = await page.addStyleTag({
    content: ".navigation-bar { display: none !important; }"
  });

  try {
    await expect(page.locator(".navigation-bar")).toHaveCSS("display", "none");
    await page.screenshot({ path, fullPage: true });
  } finally {
    await styleTag.evaluate((element) => element.remove());
  }
}


test("les quatre parcours publics essentiels sont disponibles sur bureau", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  for (const route of routes) {
    const response = await page.goto(route.path, {
      waitUntil: "domcontentloaded",
      timeout: 30_000
    });

    expect(response?.status(), `HTTP ${route.path}`).toBeLessThan(400);
    await expect(page.locator("main h1").first()).toBeVisible();
    if (route.path === "/tendances") {
      await expect(page.getByRole("link", { name: "Explorer", exact: true })).toHaveAttribute("aria-current", "page");
    }

    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    if (accessibility.violations.length > 0) {
      console.warn(
        `Audit axe-core consultatif pour ${route.path} : ${JSON.stringify(
          accessibility.violations.map(({ id, impact, help, nodes }) => ({
            id,
            impact,
            help,
            targets: nodes.map((node) => node.target)
          }))
        )}`
      );
    }
  }

  expect(pageErrors, "Erreurs JavaScript sur les parcours publics").toEqual([]);
});

test("l’accueil reste utilisable sur les classes de fenêtre Material et en hauteur compacte", async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: "light" });
  for (const viewport of responsiveViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto("/", {
      waitUntil: "domcontentloaded",
      timeout: 30_000
    });

    expect(response?.status(), `HTTP accueil en ${viewport.name}`).toBeLessThan(400);
    await expect(page.locator("main h1").first()).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow, `Débordement horizontal en ${viewport.name}`).toBe(false);

    if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
      await captureFullPageWithoutNavigationBar(page, testInfo.outputPath(`accueil-${viewport.name}.png`));
      if (viewport.name === "mobile" || viewport.name === "mobile-etroit") {
        const suffix = viewport.name === "mobile" ? "mobile" : "mobile-etroit";
        await page.screenshot({
          path: testInfo.outputPath(`accueil-${suffix}-premier-ecran.png`)
        });
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.screenshot({
          path: testInfo.outputPath(`accueil-${suffix}-bas-de-page.png`)
        });
      }
    }
  }
});


test("les fiches restent consultables sans compte et les favoris renvoient vers la connexion sur mobile", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const viewport of [
    { name: "mobile-etroit", width: 320, height: 740 },
    { name: "mobile", width: 390, height: 844 },
    { name: "medium-minimum", width: 600, height: 900 },
    { name: "expanded", width: 840, height: 900 },
    { name: "bureau-large", width: 1280, height: 900 }
  ]) {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto("/prenoms/alice", {
      waitUntil: "domcontentloaded",
      timeout: 30_000
    });

    expect(response?.status(), `HTTP fiche Alice en ${viewport.name}`).toBeLessThan(400);
    await expect(page.locator("main h1").first()).toBeVisible();
    const relatedChevron = page.locator(".profile-discovery .card-arrow svg").first();
    await expect(relatedChevron).toBeVisible();

    const favoriteLink = page.getByRole("link", { name: "Se connecter pour enregistrer", exact: true });
    await expect(favoriteLink).toBeVisible();
    const favoriteLayout = await favoriteLink.evaluate((element) => {
      const content = element.lastElementChild;
      const textNode = [...(content?.childNodes ?? [])].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      const cardCopy = element.closest(".profile-hero-copy");
      if (!content || !textNode || !cardCopy) throw new Error("Le bouton de connexion doit rester dans le contenu de la fiche.");
      const range = document.createRange();
      range.selectNodeContents(textNode);
      return {
        buttonRight: element.getBoundingClientRect().right,
        contentRight: content.getBoundingClientRect().right,
        availableRight: cardCopy.getBoundingClientRect().right,
        textRight: range.getBoundingClientRect().right,
        textLines: range.getClientRects().length
      };
    });
    expect(favoriteLayout.buttonRight, `Le bouton de connexion reste dans la fiche en ${viewport.name}`).toBeLessThanOrEqual(favoriteLayout.availableRight + 1);
    expect(favoriteLayout.contentRight, `Le contenu du bouton reste dans sa surface en ${viewport.name}`).toBeLessThanOrEqual(favoriteLayout.buttonRight + 1);
    expect(favoriteLayout.textRight, `Le libellé du bouton reste visible en ${viewport.name}`).toBeLessThanOrEqual(favoriteLayout.buttonRight + 1);
    if (viewport.name === "mobile-etroit") {
      expect(favoriteLayout.textLines, "Le libellé long se replie dans le bouton à 320 px.").toBeGreaterThan(1);
    }

    const returnLink = page.getByRole("link", { name: "Retour au catalogue", exact: true });
    const returnLinkLayout = await returnLink.evaluate((element) => {
      const content = element.firstElementChild;
      const icon = content?.querySelector("svg");
      const textNode = [...(content?.childNodes ?? [])].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      if (!content || !icon || !textNode) throw new Error("Le lien de retour doit contenir une ligne de contenu, son icône et son libellé.");
      const iconBounds = icon.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(textNode);
      const textBounds = range.getBoundingClientRect();
      return {
        display: getComputedStyle(element).display,
        contentDisplay: getComputedStyle(content).display,
        contentDirection: getComputedStyle(content).flexDirection,
        textLines: range.getClientRects().length,
        height: element.getBoundingClientRect().height,
        iconCenter: iconBounds.top + iconBounds.height / 2,
        textCenter: textBounds.top + textBounds.height / 2
      };
    });
    expect(returnLinkLayout.display, `Composition M3 du retour en ${viewport.name}`).toBe("inline-flex");
    expect(returnLinkLayout.contentDisplay, `Ligne de contenu M3 en ${viewport.name}`).toBe("flex");
    expect(returnLinkLayout.contentDirection, `Direction de contenu M3 en ${viewport.name}`).toBe("row");
    expect(returnLinkLayout.textLines, `Libellé sur une ligne en ${viewport.name}`).toBe(1);
    expect(returnLinkLayout.height, `Cible tactile du retour en ${viewport.name}`).toBeGreaterThanOrEqual(48);
    expect(Math.abs(returnLinkLayout.iconCenter - returnLinkLayout.textCenter), `Alignement icône/libellé en ${viewport.name}`).toBeLessThan(2);
    const tocLink = page.getByRole("link", { name: "Origine", exact: true });
    const tocLayout = await tocLink.evaluate((element) => ({
      display: getComputedStyle(element).display,
      height: element.getBoundingClientRect().height
    }));
    expect(tocLayout.display, `Sommaire M3 en ${viewport.name}`).toBe("inline-flex");
    expect(tocLayout.height, `Cible tactile du sommaire en ${viewport.name}`).toBeGreaterThanOrEqual(48);
    const readingColumnWidth = await page.locator(".profile-sections").evaluate((element) => element.getBoundingClientRect().width);
    expect(readingColumnWidth, `Largeur de lecture en ${viewport.name}`).toBeGreaterThan(viewport.width < 600 ? viewport.width - 80 : 300);
    if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
      await captureFullPageWithoutNavigationBar(page, testInfo.outputPath(`fiche-alice-${viewport.name}-clair.png`));
      if (viewport.name === "mobile" || viewport.name === "mobile-etroit") {
        const suffix = viewport.name === "mobile" ? "mobile" : "mobile-etroit";
        await page.screenshot({
          path: testInfo.outputPath(`fiche-alice-${suffix}-premier-ecran.png`)
        });
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.screenshot({
          path: testInfo.outputPath(`fiche-alice-${suffix}-bas-de-page.png`)
        });
      }
    }
  }

  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/prenoms/alice", { waitUntil: "domcontentloaded", timeout: 30_000 });
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await captureFullPageWithoutNavigationBar(page, testInfo.outputPath("fiche-alice-mobile-sombre.png"));
  }

  const favoriteLink = page.getByRole("link", { name: "Se connecter pour enregistrer" });
  await expect(favoriteLink).toBeVisible();
  await expect(favoriteLink).toBeEnabled();
  await expect(favoriteLink).toHaveAttribute("href", "/compte?redirect=%2Fprenoms%2Falice");
  await expect(page.getByText("Les favoris sont conservés dans votre compte et synchronisés entre vos appareils.")).toBeVisible();
});


test("les parcours secondaires disposent de captures diagnostiques pleine page", async ({ page }, testInfo) => {
  test.skip(process.env.PLAYWRIGHT_DIAGNOSTICS !== "true", "Captures temporaires réservées à la revue visuelle.");
  test.setTimeout(120_000);

  const routesToCapture = [
    { name: "catalogue", path: "/prenoms" },
    { name: "tendances", path: "/tendances" },
    { name: "comparateur", path: "/comparer" },
    { name: "favoris", path: "/favoris" },
    { name: "compte", path: "/compte" }
  ];
  const viewports = [
    { name: "mobile-etroit", width: 320, height: 740 },
    { name: "mobile", width: 390, height: 844 },
    { name: "medium", width: 600, height: 900 },
    { name: "expanded", width: 840, height: 900 },
    { name: "bureau-large", width: 1280, height: 900 }
  ];

  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme });
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const route of routesToCapture) {
        const response = await page.goto(route.path, {
          waitUntil: "domcontentloaded",
          timeout: 30_000
        });
        expect(response?.status(), `HTTP ${route.path} en ${viewport.name} / ${theme}`).toBeLessThan(400);
        await expect(page.locator("main h1").first()).toBeVisible();
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const accountAction = page.getByRole("link", { name: "Mon compte", exact: true });
        const accountActionLayout = await accountAction.evaluate((element) => ({
          whiteSpace: getComputedStyle(element).whiteSpace,
          height: element.getBoundingClientRect().height,
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth
        }));
        expect(accountActionLayout.whiteSpace, `Libellé Mon compte sans retour à la ligne en ${viewport.name} / ${theme}`).toBe("nowrap");
        expect(accountActionLayout.height, `Cible tactile Mon compte en ${viewport.name} / ${theme}`).toBeGreaterThanOrEqual(48);
        expect(accountActionLayout.scrollWidth, `Libellé Mon compte contenu en ${viewport.name} / ${theme}`).toBeLessThanOrEqual(accountActionLayout.clientWidth);
        const hasHorizontalOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth
        );
        expect(hasHorizontalOverflow, `Débordement horizontal sur ${route.path} en ${viewport.name} / ${theme}`).toBe(false);
        if (route.name === "favoris") {
          await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
        }
        await page.screenshot({
          path: testInfo.outputPath(`${route.name}-${viewport.name}-${theme}-premier-ecran.png`)
        });
        await captureFullPageWithoutNavigationBar(page, testInfo.outputPath(`${route.name}-${viewport.name}-${theme}-pleine-page.png`));
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.screenshot({
          path: testInfo.outputPath(`${route.name}-${viewport.name}-${theme}-bas-de-page.png`)
        });
      }
    }
  }
});


test("l’accueil dispose d’une capture pleine page en thème sombre", async ({ page }, testInfo) => {
  test.skip(process.env.PLAYWRIGHT_DIAGNOSTICS !== "true", "Capture temporaire réservée à la revue visuelle.");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto("/", { waitUntil: "domcontentloaded", timeout: 30_000 });
  expect(response?.status(), "HTTP accueil sombre").toBeLessThan(400);
  await expect(page.locator("main h1").first()).toBeVisible();
  await captureFullPageWithoutNavigationBar(page, testInfo.outputPath("accueil-mobile-sombre.png"));
});
