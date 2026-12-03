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


test("la barre supérieure occupe toute la fenêtre et le rail commence dessous", async ({ page }) => {
  for (const viewport of [
    { name: "medium", width: 600, height: 900, rail: true },
    { name: "tablette", width: 768, height: 1024, rail: true },
    { name: "expanded", width: 840, height: 900, rail: true },
    { name: "bureau-large", width: 1280, height: 900, rail: true },
    { name: "mobile", width: 390, height: 844, rail: false },
    { name: "paysage-compact", width: 768, height: 420, rail: false }
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/", { waitUntil: "domcontentloaded", timeout: 30_000 });

    const shell = await page.evaluate(() => {
      const topBar = document.querySelector(".top-app-bar");
      const rail = document.querySelector(".navigation-rail");
      const navigationBar = document.querySelector(".navigation-bar");
      if (!topBar || !rail || !navigationBar) throw new Error("Le shell de navigation est incomplet.");
      const top = topBar.getBoundingClientRect();
      const side = rail.getBoundingClientRect();
      return {
        topBar: { left: top.left, top: top.top, right: top.right, bottom: top.bottom },
        rail: {
          display: getComputedStyle(rail).display,
          left: side.left,
          top: side.top,
          width: side.width
        },
        navigationBarDisplay: getComputedStyle(navigationBar).display
      };
    });

    expect(shell.topBar.left, `Départ du TopAppBar en ${viewport.name}`).toBe(0);
    expect(shell.topBar.right, `Largeur du TopAppBar en ${viewport.name}`).toBe(viewport.width);
    if (viewport.rail) {
      expect(shell.rail.display, `NavigationRail visible en ${viewport.name}`).toBe("flex");
      expect(shell.rail.left, `Alignement du rail en ${viewport.name}`).toBe(0);
      expect(shell.rail.top, `Le rail commence sous le TopAppBar en ${viewport.name}`).toBe(shell.topBar.bottom);
      expect(shell.rail.width, `Largeur du rail en ${viewport.name}`).toBe(80);
      expect(shell.navigationBarDisplay, `NavigationBar masquée en ${viewport.name}`).toBe("none");
    } else {
      expect(shell.rail.display, `NavigationRail masqué en ${viewport.name}`).toBe("none");
      expect(shell.navigationBarDisplay, `NavigationBar visible en ${viewport.name}`).toBe("block");
    }
  }
});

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


test("les fiches restent consultables sans compte et les favoris ouvrent une Snackbar de connexion", async ({ page }, testInfo) => {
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
    const response = await page.goto(viewport.name === "mobile-etroit" ? "/prenoms/alice?retour_vue=catalogue&retour_q=ali" : "/prenoms/alice", {
      waitUntil: "domcontentloaded",
      timeout: 30_000
    });

    expect(response?.status(), `HTTP fiche Alice en ${viewport.name}`).toBeLessThan(400);
    await expect(page.locator("main h1").first()).toBeVisible();
    const profileHeader = page.locator(".profile-hero");
    const profileHeaderHeight = await profileHeader.evaluate((element) => element.getBoundingClientRect().height);
    expect(profileHeaderHeight, `En-tête compact en ${viewport.name}`).toBeLessThan(280);
    await expect(page.locator(".profile-monogram")).toHaveCount(0);
    await expect(profileHeader.getByText("Féminin", { exact: true })).toBeVisible();
    const compareAction = profileHeader.getByRole("link", { name: "Comparer", exact: true });
    await expect(compareAction).toBeVisible();
    const shareAction = page.getByRole("button", { name: "Partager la fiche", exact: true });
    await expect(shareAction).toBeVisible();
    const shareBounds = await shareAction.boundingBox();
    expect(shareBounds?.width).toBe(48);
    expect(shareBounds?.height).toBe(48);

    const relatedChevron = page.locator(".profile-discovery .card-arrow svg").first();
    await expect(relatedChevron).toBeVisible();

    const favoriteButton = page.getByRole("button", { name: "Ajouter aux favoris : Alice", exact: true });
    await expect(favoriteButton).toBeVisible();
    await expect(favoriteButton).toBeEnabled();
    await expect(favoriteButton).not.toHaveAttribute("aria-pressed");
    const favoriteLayout = await favoriteButton.evaluate((element) => ({
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
      iconWidth: element.querySelector("svg")?.getBoundingClientRect().width,
      iconHeight: element.querySelector("svg")?.getBoundingClientRect().height
    }));
    expect(favoriteLayout.width, `Cible IconButton en ${viewport.name}`).toBe(48);
    expect(favoriteLayout.height, `Cible IconButton en ${viewport.name}`).toBe(48);
    expect(favoriteLayout.iconWidth, `Icône du cœur en ${viewport.name}`).toBe(24);
    expect(favoriteLayout.iconHeight, `Icône du cœur en ${viewport.name}`).toBe(24);

    if (viewport.name === "mobile-etroit") {
      await favoriteButton.click();
      const loginSnackbar = page.getByRole("status").filter({ hasText: "Connectez-vous pour enregistrer ce prénom dans vos favoris." });
      await expect(loginSnackbar).toBeVisible();
      const loginAction = loginSnackbar.getByRole("link", { name: "Se connecter", exact: true });
      await expect(loginAction).toHaveAttribute("href", viewport.name === "mobile-etroit" ? "/compte?redirect=%2Fprenoms%2Falice%3Fretour_vue%3Dcatalogue%26retour_q%3Dali" : "/compte?redirect=%2Fprenoms%2Falice");
      await expect(loginSnackbar).toHaveCSS("position", "fixed");
      if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
        await page.screenshot({ path: testInfo.outputPath("fiche-alice-favori-snackbar-mobile-etroit.png") });
      }
      const dismissAction = loginSnackbar.getByRole("button", { name: "Fermer", exact: true });
      await expect(dismissAction).toBeVisible();
      await dismissAction.click();
      await expect(loginSnackbar).toBeHidden();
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
  const favoriteButton = page.getByRole("button", { name: "Ajouter aux favoris : Alice", exact: true });
  await expect(favoriteButton).toBeVisible();
  await favoriteButton.click();
  const loginSnackbar = page.getByRole("status").filter({ hasText: "Connectez-vous pour enregistrer ce prénom dans vos favoris." });
  await expect(loginSnackbar).toBeVisible();
  await expect(loginSnackbar.getByRole("link", { name: "Se connecter", exact: true })).toHaveAttribute("href", "/compte?redirect=%2Fprenoms%2Falice");
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await captureFullPageWithoutNavigationBar(page, testInfo.outputPath("fiche-alice-mobile-sombre.png"));
  }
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
