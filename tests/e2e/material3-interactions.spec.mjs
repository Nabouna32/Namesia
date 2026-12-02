import { expect, test } from "@playwright/test";

async function expectTextFieldLabelSeparated(control, description) {
  const container = control.locator("xpath=..");
  await expect.poll(
    () => container.evaluate((element) => element.style.getPropertyValue("--text-field-label-progress")),
    { message: `${description} : le ressort du label doit atteindre sa cible.` }
  ).toBe("1");
  const geometry = await container.evaluate((element) => {
    const input = element.querySelector("input, textarea");
    const label = element.querySelector("label");
    if (!input || !label) throw new Error("Le TextField doit exposer son contrôle et son label.");
    const labelBottom = label.getBoundingClientRect().bottom;
    const contentTop = input.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(input).paddingTop);
    return { labelBottom, contentTop, gap: contentTop - labelBottom };
  });
  expect(geometry.gap, `${description} : le label ne doit pas recouvrir la zone de saisie.`).toBeGreaterThanOrEqual(-0.5);
}

async function expectFilledTextPositionTracksLabel(control, description) {
  const container = control.locator("xpath=..");
  const geometry = await container.evaluate((element) => {
    const input = element.querySelector("input, textarea");
    if (!input) throw new Error("Le TextField filled doit exposer son contrôle.");
    const containerStyle = getComputedStyle(element);
    const inputStyle = getComputedStyle(input);
    const progress = Number(containerStyle.getPropertyValue("--text-field-label-progress"));
    const verticalPadding = Number.parseFloat(containerStyle.getPropertyValue("--text-field-label-top-padding"));
    const bodyLargeLineHeight = Number.parseFloat(inputStyle.getPropertyValue("--md-sys-typescale-body-large-line-height"));
    const bodySmallLineHeight = Number.parseFloat(inputStyle.getPropertyValue("--md-sys-typescale-body-small-line-height"));
    return {
      progress,
      actualTop: Number.parseFloat(inputStyle.paddingTop),
      expectedTop: verticalPadding + bodyLargeLineHeight * (1 - progress) + bodySmallLineHeight * progress,
      actualBottom: Number.parseFloat(inputStyle.paddingBottom),
      expectedBottom: verticalPadding * progress
    };
  });
  expect(Math.abs(geometry.actualTop - geometry.expectedTop), `${description} : le texte suit la hauteur interpolée du label.`).toBeLessThanOrEqual(0.5);
  expect(Math.abs(geometry.actualBottom - geometry.expectedBottom), `${description} : le padding inférieur suit la progression du label.`).toBeLessThanOrEqual(0.5);
}

async function pressAndInspectRipple(page, target, testInfo, screenshotName, waitForRelease, rippleLayerSelector = ":scope > .m3-ripple-layer") {
  await target.evaluate((element) => {
    element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  });
  const bounds = await target.boundingBox();
  if (!bounds) throw new Error(`La cible interactive ${screenshotName} doit être visible.`);

  const pointRatio = screenshotName === "elevated-card-prenom" ? 0.5 : 0.18;
  await target.click({
    trial: true,
    position: { x: bounds.width * pointRatio, y: bounds.height / 2 }
  });
  const currentBounds = await target.boundingBox();
  if (!currentBounds) throw new Error(`La cible interactive ${screenshotName} doit rester visible après le contrôle d'actionabilité.`);
  const point = {
    x: currentBounds.x + currentBounds.width * pointRatio,
    y: currentBounds.y + currentBounds.height / 2
  };

  await page.mouse.move(point.x, point.y);
  await page.mouse.down();

  const layer = target.locator(rippleLayerSelector);
  await expect(layer, `Ripple présent sur ${screenshotName}`).toBeVisible();
  if (rippleLayerSelector !== ":scope > .m3-ripple-layer") {
    const indicatorBounds = await target.locator(".navigation-item-indicator").boundingBox();
    const layerBounds = await layer.boundingBox();
    expect(layerBounds?.width).toBe(indicatorBounds?.width);
    expect(layerBounds?.height).toBe(indicatorBounds?.height);
  }

  const wave = layer.locator("[data-released]");
  const circle = wave.locator("span").first();
  const fill = circle.locator("span").first();
  await expect(fill, `Onde visible sur ${screenshotName}`).toBeVisible();
  await expect.poll(
    async () => Number(await fill.evaluate((element) => getComputedStyle(element).opacity))
  ).toBeGreaterThan(0.01);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await target.screenshot({
      path: testInfo.outputPath(`${screenshotName}-ripple-pressed.png`),
      animations: "allow"
    });
  }

  if (waitForRelease) {
    await expect(wave, `Expansion terminée avant relâchement sur ${screenshotName}`).toHaveAttribute("data-phase", "expanded");
  }

  await page.mouse.up();

  if (waitForRelease) {
    await expect(wave).toHaveAttribute("data-released", "true");
    await expect(wave, `Onde en disparition sur ${screenshotName}`).toHaveAttribute("data-phase", "releasing");
    await expect(layer).toHaveCount(0, { timeout: 1_000 });
  }

}

async function releaseRippleDuringExpansion(page, target, testInfo) {
  await target.scrollIntoViewIfNeeded();
  const bounds = await target.boundingBox();
  if (!bounds) throw new Error("La FilterChip doit être visible.");

  await page.mouse.move(bounds.x + bounds.width * 0.18, bounds.y + bounds.height / 2);
  await page.mouse.down();

  const layer = target.locator(":scope > .m3-ripple-layer");
  await expect(layer, "Ripple présent sur la FilterChip").toBeVisible();
  const wave = layer.locator("[data-released]");
  const circle = wave.locator("span").first();
  await expect(wave).toHaveAttribute("data-phase", "expanding", { timeout: 100 });
  const circleBounds = await circle.boundingBox();
  expect(circleBounds?.width ?? 0, "Le cercle du ripple doit déjà avoir son rayon initial.").toBeGreaterThan(0);
  expect(circleBounds?.height ?? 0, "Le cercle du ripple doit déjà avoir son rayon initial.").toBeGreaterThan(0);
  expect(circleBounds?.width ?? bounds.width, "La capture doit précéder la couverture complète de la FilterChip.")
    .toBeLessThan(bounds.width);
  const fill = circle.locator("span").first();
  await expect.poll(
    async () => Number(await fill.evaluate((element) => getComputedStyle(element).opacity)),
    { intervals: [5, 10, 15], timeout: 100 }
  ).toBeGreaterThan(0.01);

  const captureRippleFrame = async (fileName, elapsedMs, minimumAnimations = 3) => {
    const frame = await target.evaluate((element, animationTime) => {
      const animations = element.getAnimations({ subtree: true });
      animations.forEach((animation) => {
        animation.pause();
        animation.currentTime = animationTime;
      });
      const waveElement = element.querySelector(".m3-ripple-layer > [data-phase]");
      const circleElement = waveElement?.querySelector("span");
      const fillElement = circleElement?.querySelector("span");
      const circleBounds = circleElement?.getBoundingClientRect();
      return {
        phase: waveElement?.getAttribute("data-phase"),
        released: waveElement?.getAttribute("data-released"),
        circleWidth: circleBounds?.width ?? 0,
        circleHeight: circleBounds?.height ?? 0,
        opacity: Number(fillElement ? getComputedStyle(fillElement).opacity : 0),
        animationCount: animations.length
      };
    }, elapsedMs);
    expect(frame.animationCount, "Le ripple doit exposer ses animations CSS réelles.").toBeGreaterThanOrEqual(minimumAnimations);
    expect(frame.circleWidth, "Le cercle doit être visible au moment exact de la capture.").toBeGreaterThan(0);
    expect(frame.circleWidth, "La capture doit montrer le front avant couverture complète de la puce.")
      .toBeLessThan(bounds.width);
    expect(frame.opacity, "Le remplissage doit être visible au moment exact de la capture.").toBeGreaterThan(0.01);
    if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
      await target.screenshot({
        path: testInfo.outputPath(fileName),
        animations: "allow"
      });
    }
    await target.evaluate((element) => {
      element.getAnimations({ subtree: true }).forEach((animation) => animation.play());
    });
    return frame;
  };

  const expandingFrame = await captureRippleFrame("filter-chip-ripple-expanding.png", 30);
  expect(expandingFrame.phase).toBe("expanding");
  expect(expandingFrame.released).toBe("false");

  await page.mouse.up();
  await expect(wave).toHaveAttribute("data-released", "true");
  await expect(wave, "Le relâchement précoce doit être capturé avant la fin de l'expansion.")
    .toHaveAttribute("data-phase", "expanding");
  const earlyReleaseFrame = await captureRippleFrame("filter-chip-ripple-early-release.png", 30, 2);
  expect(earlyReleaseFrame.phase).toBe("expanding");
  expect(earlyReleaseFrame.released).toBe("true");

  await expect(wave, "Après son expansion, le ripple doit passer en disparition.")
    .toHaveAttribute("data-phase", "releasing", { timeout: 1_000 });
  await expect(layer).toHaveCount(0, { timeout: 1_000 });
}

test("les boutons, chips et cartes exposent le ripple AndroidX pendant la pression", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.goto("/prenoms/alice", { waitUntil: "networkidle", timeout: 30_000 });
  const returnLink = page.getByRole("link", { name: "Retour au catalogue", exact: true });
  await expect(returnLink).toHaveCSS("padding-inline-start", "12px");
  await expect(returnLink).toHaveCSS("padding-inline-end", "16px");

  const compareLink = page.locator(".profile-hero").getByRole("link", { name: "Comparer", exact: true });
  await expect(compareLink).toHaveCSS("padding-inline-start", "12px");
  await expect(compareLink).toHaveCSS("padding-inline-end", "16px");

  await pressAndInspectRipple(page, returnLink, testInfo, "text-button-retour-catalogue", false);
  await expect(page).toHaveURL(/\/prenoms(?:\?|$)/);

  const search = page.getByRole("searchbox", { name: "Rechercher un prénom" });
  await search.fill("Alice");
  const clearSearch = page.getByRole("button", { name: "Effacer : rechercher un prénom", exact: true });
  const iconButtonGeometry = await clearSearch.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const surface = getComputedStyle(element, "::after");
    const icon = element.querySelector("svg");
    const iconBounds = icon?.getBoundingClientRect();
    return {
      width: bounds.width,
      height: bounds.height,
      surfaceInsetTop: surface.top,
      surfaceInsetLeft: surface.left,
      iconWidth: iconBounds?.width,
      iconHeight: iconBounds?.height
    };
  });
  expect(iconButtonGeometry.width, "La cible tactile IconButton doit mesurer 48 px.").toBe(48);
  expect(iconButtonGeometry.height, "La cible tactile IconButton doit mesurer 48 px.").toBe(48);
  expect(iconButtonGeometry.surfaceInsetTop, "La surface visuelle doit être inset de 4 px.").toBe("4px");
  expect(iconButtonGeometry.surfaceInsetLeft, "La surface visuelle doit être inset de 4 px.").toBe("4px");
  expect(iconButtonGeometry.iconWidth, "L'icône standard doit mesurer 24 px.").toBe(24);
  expect(iconButtonGeometry.iconHeight, "L'icône standard doit mesurer 24 px.").toBe(24);
  await pressAndInspectRipple(page, clearSearch, testInfo, "icon-button-effacer-recherche", false);
  await expect(search).toHaveValue("");

  const unselectedFilterChip = page.locator('button[aria-pressed="false"]').first();
  await expect(unselectedFilterChip, "Une FilterChip non sélectionnée doit être disponible pour rendre le ripple discernable.").toBeVisible();
  const filterChipLabel = await unselectedFilterChip.getAttribute("aria-label")
    ?? (await unselectedFilterChip.innerText()).trim();
  const filterChip = page.getByRole("button", { name: filterChipLabel, exact: true });
  await releaseRippleDuringExpansion(page, filterChip, testInfo);

  const nameCard = page.locator("a.name-card").first();
  await expect(nameCard).toBeVisible();
  const restingCardBackground = await nameCard.evaluate((element) => getComputedStyle(element).backgroundColor);
  await nameCard.evaluate((element) => {
    element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  });
  await page.keyboard.press("Tab");
  await nameCard.focus();
  await expect(nameCard).toBeFocused();
  await expect.poll(() => nameCard.evaluate((element) => element.matches(":focus-visible")))
    .toBe(true);
  await expect(nameCard).toHaveCSS("outline-style", "none");
  await expect.poll(() => nameCard.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe(restingCardBackground);
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("elevated-card-focus-visible.png") });
  }
  await pressAndInspectRipple(page, nameCard, testInfo, "elevated-card-prenom", false);
  await expect(page).toHaveURL(/\/prenoms\/[^/?]+/);
});


test("le ripple se libère après annulation, drag et réduction des mouvements", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });

  const initialChip = page.locator('button[aria-pressed="false"]').first();
  const chipLabel = await initialChip.innerText();
  const chip = page.getByRole("button", { name: chipLabel, exact: true });
  await expect(chip).toHaveCount(1);
  await expect(chip).toBeVisible();

  const beginPress = async () => {
    const pointerIdPromise = chip.evaluate((element) => new Promise((resolve) => {
      element.addEventListener("pointerdown", (event) => resolve(event.pointerId), { once: true });
    }));
    const bounds = await chip.boundingBox();
    if (!bounds) throw new Error("La FilterChip doit être visible.");
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    const pointerId = await pointerIdPromise;
    const layer = chip.locator(":scope > .m3-ripple-layer");
    const wave = layer.locator("[data-released]");
    await expect(layer).toBeVisible();
    return { pointerId, layer, wave };
  };

  const cancelled = await beginPress();
  await chip.dispatchEvent("pointercancel", {
    pointerId: cancelled.pointerId,
    pointerType: "mouse",
    bubbles: true,
    cancelable: true
  });
  await expect(cancelled.wave).toHaveAttribute("data-released", "true");
  await expect(cancelled.wave).toHaveAttribute("data-phase", "releasing", { timeout: 1_000 });
  await expect(cancelled.layer).toHaveCount(0, { timeout: 1_000 });
  await page.mouse.up();

  const dragged = await beginPress();
  await page.mouse.move(0, 0);
  await expect(dragged.wave).toHaveAttribute("data-released", "true");
  await expect(dragged.wave).toHaveAttribute("data-phase", "releasing", { timeout: 1_000 });
  await expect(dragged.layer).toHaveCount(0, { timeout: 1_000 });
  await page.mouse.up();

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await beginPress();
  await page.mouse.up();
  await expect(reduced.layer).toHaveCount(0, { timeout: 1_000 });
});

test("une nouvelle pression termine les ripples précédents sans relâcher les autres pointeurs", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });

  const chip = page.locator('button[aria-pressed="false"]').first();
  await expect(chip).toBeVisible();
  const bounds = await chip.boundingBox();
  if (!bounds) throw new Error("La FilterChip doit être visible.");

  const dispatchPointer = async (type, pointerId, isPrimary, offsetX) => {
    await chip.evaluate((element, event) => {
      element.dispatchEvent(new PointerEvent(event.type, {
        bubbles: true,
        cancelable: true,
        pointerId: event.pointerId,
        pointerType: "touch",
        isPrimary: event.isPrimary,
        button: 0,
        buttons: event.type === "pointerdown" ? 1 : 0,
        clientX: event.clientX,
        clientY: event.clientY
      }));
    }, {
      type,
      pointerId,
      isPrimary,
      clientX: bounds.x + offsetX,
      clientY: bounds.y + bounds.height / 2
    });
  };

  const layer = chip.locator(":scope > .m3-ripple-layer");
  await dispatchPointer("pointerdown", 31, true, bounds.width * 0.35);
  await expect(layer.locator('[data-released="false"]')).toHaveCount(1);
  await dispatchPointer("pointerdown", 32, false, bounds.width * 0.65);

  const previousRipple = layer.locator('[data-released="true"]');
  await expect(previousRipple).toHaveCount(1);
  await expect(layer.locator('[data-released="false"]')).toHaveCount(1);
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("ripple-simultaneous-start.png"), fullPage: true });
  }
  await expect(previousRipple).toHaveAttribute("data-phase", "releasing", { timeout: 1_000 });
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("ripple-previous-releasing.png"), fullPage: true });
  }
  await expect(previousRipple).toHaveCount(0, { timeout: 1_000 });
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("ripple-previous-removed.png"), fullPage: true });
  }

  await dispatchPointer("pointerup", 31, true, bounds.width * 0.35);
  await expect(layer.locator('[data-released="false"]')).toHaveCount(1);
  await dispatchPointer("pointerup", 32, false, bounds.width * 0.65);
  await expect(layer).toHaveCount(0, { timeout: 1_000 });
});

test("InputChip et destinations compactes/rail exposent leur ripple", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/comparer?prenoms=alice,emma", { waitUntil: "networkidle", timeout: 30_000 });

  const inputChip = page.getByRole("button", { name: "Retirer Alice de la sélection", exact: true });
  await expect(inputChip).toBeVisible();
  const inputChipBounds = await inputChip.boundingBox();
  expect(inputChipBounds?.height).toBe(48);
  await pressAndInspectRipple(page, inputChip, testInfo, "input-chip-retrait", false);
  await expect(inputChip).toHaveCount(0);

  await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });
  const activeCompactDestination = page.locator(".navigation-bar a.navigation-item[href='/prenoms']");
  const secondaryColor = await page.locator("body").evaluate((element) => {
    const probe = document.createElement("span");
    probe.style.color = "color-mix(in srgb, var(--md-sys-color-on-surface-variant) 0%, var(--md-sys-color-secondary) 100%)";
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(activeCompactDestination.locator(".navigation-item-label")).toHaveCSS("color", secondaryColor);
  const compactDestination = page.locator(".navigation-bar a.navigation-item[href='/favoris']");
  await expect(compactDestination).toBeVisible();
  await expect(compactDestination).toHaveCSS("row-gap", "6px");
  await expect(compactDestination.locator(".navigation-item-indicator")).toHaveCSS("width", "56px");
  const indicatorMotion = await activeCompactDestination.evaluate((element) => {
    const indicator = element.querySelector(".navigation-item-indicator");
    if (!indicator) throw new Error("L'indicateur actif doit être présent.");
    const surface = getComputedStyle(indicator, "::before");
    return {
      width: surface.width,
      opacity: surface.opacity,
      progress: element.style.getPropertyValue("--navigation-indicator-progress"),
      alpha: element.style.getPropertyValue("--navigation-indicator-alpha"),
      colorProgress: element.style.getPropertyValue("--navigation-color-progress")
    };
  });
  expect(indicatorMotion.width).toBe("56px");
  expect(indicatorMotion.opacity).toBe("1");
  expect(indicatorMotion.progress).toBe("1");
  expect(indicatorMotion.alpha).toBe("1");
  expect(indicatorMotion.colorProgress).toBe("100%");
  const inactiveIndicator = await compactDestination.evaluate((element) => {
    const indicator = element.querySelector(".navigation-item-indicator");
    if (!indicator) throw new Error("L'indicateur inactif doit être présent.");
    const surface = getComputedStyle(indicator, "::before");
    return {
      width: surface.width,
      opacity: surface.opacity,
      progress: element.style.getPropertyValue("--navigation-indicator-progress"),
      alpha: element.style.getPropertyValue("--navigation-indicator-alpha"),
      colorProgress: element.style.getPropertyValue("--navigation-color-progress")
    };
  });
  expect(inactiveIndicator.width).toBe("56px");
  expect(inactiveIndicator.opacity).toBe("0");
  expect(inactiveIndicator.progress).toBe("0");
  expect(inactiveIndicator.alpha).toBe("0");
  expect(inactiveIndicator.colorProgress).toBe("0%");
  await pressAndInspectRipple(page, compactDestination, testInfo, "navigation-bar-favoris", false, ".navigation-item-indicator > .m3-ripple-layer");
  await expect(page).toHaveURL(/\/favoris(?:\?|$)/);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });
  const activeRailDestination = page.locator(".navigation-rail a.navigation-item[href='/prenoms']");
  await expect(activeRailDestination.locator(".navigation-item-label")).toHaveCSS("color", secondaryColor);
  const railDestination = page.locator(".navigation-rail a.navigation-item[href='/comparer']");
  await expect(railDestination).toBeVisible();
  const railContainer = page.locator(".navigation-rail");
  const surfaceColor = await page.locator("body").evaluate((element) => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--md-sys-color-surface)";
    element.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  await expect(railContainer).toHaveCSS("width", "80px");
  await expect(railContainer).toHaveCSS("top", "64px");
  await expect(railContainer).toHaveCSS("padding-top", "4px");
  await expect(railContainer).toHaveCSS("padding-bottom", "4px");
  await expect(railContainer).toHaveCSS("padding-left", "0px");
  await expect(railContainer).toHaveCSS("background-color", surfaceColor);
  await expect(railDestination).toHaveCSS("width", "80px");
  await expect(railDestination).toHaveCSS("min-height", "56px");
  await expect(railDestination).toHaveCSS("padding-top", "0px");
  await expect(railDestination).toHaveCSS("row-gap", "4px");
  const railItemBounds = await railDestination.boundingBox();
  const railIndicatorBounds = await railDestination.locator(".navigation-item-indicator").boundingBox();
  expect(railItemBounds?.height).toBe(56);
  expect(railIndicatorBounds?.y).toBe(railItemBounds?.y);
  expect(railIndicatorBounds?.height).toBe(32);
  await expect(railDestination.locator(".navigation-item-indicator")).toHaveCSS("width", "56px");
  await pressAndInspectRipple(page, railDestination, testInfo, "navigation-rail-comparer", false, ".navigation-item-indicator > .m3-ripple-layer");
  await expect(page).toHaveURL(/\/comparer(?:\?|$)/);
  await expect.poll(() => railDestination.evaluate((element) =>
    Number.parseFloat(element.style.getPropertyValue("--navigation-indicator-progress"))
  )).toBe(1);

  await page.setViewportSize({ width: 768, height: 420 });
  await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });
  const landscapeNavigation = page.locator(".navigation-bar a.navigation-item[href='/prenoms']");
  const landscapeIndicator = landscapeNavigation.locator(".navigation-item-indicator");
  await expect(page.locator(".navigation-bar")).toBeVisible();
  await expect(page.locator(".navigation-rail")).toHaveCSS("display", "none");
  const trendsLink = page.getByRole("link", { name: /Voir les tendances 2025/ });
  const trendsLinkBox = await trendsLink.boundingBox();
  const navigationBarBox = await page.locator(".navigation-bar").boundingBox();
  expect(trendsLinkBox).not.toBeNull();
  expect(navigationBarBox).not.toBeNull();
  expect(trendsLinkBox.y + trendsLinkBox.height)
    .toBeLessThan(navigationBarBox.y);
  await expect(landscapeNavigation).toHaveCSS("flex-direction", "row");
  await expect(landscapeNavigation).toHaveCSS("gap", "8px");
  await expect(landscapeIndicator).toHaveCSS("width", "48px");
  await expect(landscapeIndicator).toHaveCSS("height", "40px");
  const landscapeIndicatorSurface = await landscapeIndicator.evaluate((element) => {
    const surface = getComputedStyle(element, "::before");
    return { width: surface.width, opacity: surface.opacity };
  });
  expect(landscapeIndicatorSurface.width).toBe("48px");
  expect(landscapeIndicatorSurface.opacity).toBe("1");
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("navigation-bar-landscape-compact.png") });
  }
});

test("les ressorts AndroidX animent les destinations réelles et gèrent les interruptions", async ({ page }, testInfo) => {
  for (const viewport of [
    { width: 390, height: 844, shell: ".navigation-bar" },
    { width: 1280, height: 900, shell: ".navigation-rail" }
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });

    const destination = (href) => page.locator(`${viewport.shell} a.navigation-item[href="${href}"]`);
    const explorer = destination("/prenoms");
    const favorites = destination("/favoris");
    const compare = destination("/comparer");
    const progress = (element) => element.evaluate((node) =>
      Number.parseFloat(node.style.getPropertyValue("--navigation-indicator-progress"))
    );
    const effects = (element) => element.evaluate((node) =>
      Number.parseFloat(node.style.getPropertyValue("--navigation-indicator-alpha"))
    );
    const colorProgress = (element) => element.evaluate((node) =>
      Number.parseFloat(node.style.getPropertyValue("--navigation-color-progress"))
    );
    const observeTransitionStart = (href, previousHref) => page.evaluate(({ shell, href, previousHref }) =>
      new Promise((resolve) => {
        const destination = document.querySelector(`${shell} a.navigation-item[href="${href}"]`);
        const previous = previousHref
          ? document.querySelector(`${shell} a.navigation-item[href="${previousHref}"]`)
          : null;
        if (!destination) throw new Error("La destination observée doit être présente.");
        const observe = () => {
          const value = Number.parseFloat(destination.style.getPropertyValue("--navigation-indicator-progress"));
          if (value > 0) {
            resolve({
              progress: value,
              previousProgress: previous
                ? Number.parseFloat(previous.style.getPropertyValue("--navigation-indicator-progress"))
                : null,
              pathname: window.location.pathname
            });
            return;
          }
          requestAnimationFrame(observe);
        };
        requestAnimationFrame(observe);
      }), { shell: viewport.shell, href, previousHref });
    const clickDestination = async (element) => {
      await element.scrollIntoViewIfNeeded();
      const bounds = await element.boundingBox();
      if (!bounds) throw new Error("La destination à cliquer doit être visible.");
      await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    };

    await expect(explorer).toHaveAttribute("aria-current", "page");
    await expect.poll(() => progress(favorites)).toBe(0);

    const favoritesStart = observeTransitionStart("/favoris");
    await clickDestination(favorites);
    const firstTransition = await favoritesStart;
    expect(firstTransition.pathname).toBe("/favoris");
    expect(firstTransition.progress).toBeGreaterThan(0);
    expect(firstTransition.progress).toBeLessThan(1);

    const compareStart = observeTransitionStart("/comparer", "/favoris");
    await clickDestination(compare);
    const interruptedTransition = await compareStart;
    expect(interruptedTransition.pathname).toBe("/comparer");
    expect(interruptedTransition.progress).toBeGreaterThan(0);
    expect(interruptedTransition.progress).toBeLessThan(1);
    expect(interruptedTransition.previousProgress).toBeGreaterThan(0);
    expect(interruptedTransition.previousProgress).toBeLessThan(1);

    await expect.poll(() => progress(compare), { intervals: [5, 10, 20], timeout: 1_000 }).toBe(1);
    await expect.poll(() => effects(compare), { intervals: [5, 10, 20], timeout: 1_000 }).toBe(1);
    await expect.poll(() => colorProgress(compare), { intervals: [5, 10, 20], timeout: 1_000 }).toBe(100);
    await expect.poll(() => progress(favorites), { intervals: [5, 10, 20], timeout: 1_000 }).toBe(0);
    await expect.poll(() => effects(favorites), { intervals: [5, 10, 20], timeout: 1_000 }).toBe(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await explorer.click();
    await expect(page).toHaveURL(/\/prenoms(?:\?|$)/);
    await expect.poll(() => progress(explorer), { intervals: [1, 5, 10], timeout: 1_000 }).toBe(1);
    await expect.poll(() => effects(explorer), { intervals: [1, 5, 10], timeout: 1_000 }).toBe(1);
    await expect.poll(() => progress(compare), { intervals: [1, 5, 10], timeout: 1_000 }).toBe(0);
  }
});

test("Checkbox expose son ripple autonome non borné dans une fixture isolée", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/test-fixtures/material3/checkbox", { waitUntil: "networkidle", timeout: 30_000 });

  const unchecked = page.getByRole("checkbox", { name: "Checkbox interactive" });
  const uncheckedRoot = unchecked.locator("xpath=..");
  await expect(unchecked).toBeVisible();
  await expect(uncheckedRoot).toHaveCSS("width", "48px");
  await expect(uncheckedRoot).toHaveCSS("height", "48px");
  await pressAndInspectRipple(page, uncheckedRoot, testInfo, "checkbox-ripple-unchecked", true);
  await expect(unchecked).toBeChecked();

  const checked = page.getByRole("checkbox", { name: "Checkbox sélectionnée" });
  const checkedRoot = checked.locator("xpath=..");
  await expect(checked).toBeChecked();
  await pressAndInspectRipple(page, checkedRoot, testInfo, "checkbox-ripple-checked", true);

  const disabled = page.getByRole("checkbox", { name: "Checkbox désactivée" });
  const disabledRoot = disabled.locator("xpath=..");
  await expect(disabled).toBeDisabled();
  await expect(disabledRoot.locator(":scope > .m3-ripple-layer")).toHaveCount(0);
});

test("FilledCard applique son conteneur tonal et son élévation au survol", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/tendances", { waitUntil: "networkidle", timeout: 30_000 });

  const filledCard = page.locator("main.page-main ol li a").first();
  await expect(filledCard).toBeVisible();
  await expect(filledCard).toHaveCSS("border-top-width", "0px");
  const restingBackground = await filledCard.evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect(filledCard).toHaveCSS("box-shadow", "none");

  await filledCard.hover();
  await expect.poll(() => filledCard.evaluate((element) => getComputedStyle(element).boxShadow))
    .not.toBe("none");
  await expect.poll(() => filledCard.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe(restingBackground);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("filled-card-hover.png") });
  }
});

test("les trois variantes Card exposent la hiérarchie tonale AndroidX en clair et sombre", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await page.goto("/test-fixtures/material3/card", { waitUntil: "networkidle", timeout: 30_000 });

  const inspectSurfaces = () => page.evaluate(() => {
    const resolve = (token) => {
      const probe = document.createElement("span");
      probe.style.setProperty("background-color", "var(" + token + ")");
      document.body.append(probe);
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    };
    const readCard = (id) => {
      const element = document.querySelector('[data-testid="' + id + '"]');
      if (!element) throw new Error("Carte de diagnostic absente : " + id);
      const style = getComputedStyle(element);
      return {
        background: style.backgroundColor,
        borderTopWidth: style.borderTopWidth,
        boxShadow: style.boxShadow
      };
    };
    return {
      pageBackground: getComputedStyle(document.body).backgroundColor,
      tokens: {
        background: resolve("--md-sys-color-background"),
        surface: resolve("--md-sys-color-surface"),
        surfaceContainerLow: resolve("--md-sys-color-surface-container-low"),
        surfaceContainerHighest: resolve("--md-sys-color-surface-container-highest")
      },
      filled: readCard("filled-card"),
      elevated: readCard("elevated-card"),
      outlined: readCard("outlined-card")
    };
  });

  const light = await inspectSurfaces();
  expect(light.pageBackground).toBe(light.tokens.background);
  expect(light.tokens.background).toBe(light.tokens.surface);
  expect(light.filled.background).toBe(light.tokens.surfaceContainerHighest);
  expect(light.elevated.background).toBe(light.tokens.surfaceContainerLow);
  expect(light.outlined.background).toBe(light.tokens.surface);
  expect(light.filled.borderTopWidth).toBe("0px");
  expect(light.elevated.boxShadow).not.toBe("none");
  expect(light.outlined.borderTopWidth).toBe("1px");
  expect(light.outlined.boxShadow).toBe("none");

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("card-variants-light.png"), fullPage: true });
  }

  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  await page.mouse.move(0, 0);
  await page.reload({ waitUntil: "networkidle", timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)).toBe(true);
  const dark = await inspectSurfaces();
  expect(dark.pageBackground).toBe(dark.tokens.background);
  expect(dark.tokens.background).toBe(dark.tokens.surface);
  expect(dark.filled.background).toBe(dark.tokens.surfaceContainerHighest);
  expect(dark.elevated.background).toBe(dark.tokens.surfaceContainerLow);
  expect(dark.outlined.background).toBe(dark.tokens.surface);
  expect(dark.filled.background).not.toBe(light.filled.background);
  expect(dark.elevated.background).not.toBe(light.elevated.background);
  expect(dark.outlined.background).not.toBe(light.outlined.background);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("card-variants-dark.png"), fullPage: true });
  }
});

test("le panneau de connexion Admin utilise Card Outlined en clair et sombre", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await page.goto("/admin", { waitUntil: "domcontentloaded", timeout: 30_000 });

  await expect(page.getByRole("heading", { name: "Connexion à l'administration" })).toBeVisible({ timeout: 15_000 });
  const panel = page.getByTestId("admin-panel");
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await expect(panel).toHaveCSS("border-top-width", "1px");
  await expect(panel).toHaveCSS("box-shadow", "none");

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("admin-login-light.png"), fullPage: true });
  }

  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  await expect(panel).toBeVisible();
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("admin-login-dark.png"), fullPage: true });
  }
});

test("ListItem label du comparateur active la Checkbox avec ripple borné", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/comparer", { waitUntil: "networkidle", timeout: 30_000 });

  const row = page.locator('fieldset label[data-lines="two"]').first();
  const checkbox = row.locator('input[type="checkbox"]');
  await expect(row).toBeVisible();
  await expect(checkbox).not.toBeChecked();
  const restingBackground = await row.evaluate((element) => getComputedStyle(element).backgroundColor);

  await row.hover();
  await expect.poll(() => row.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe(restingBackground);

  await page.mouse.down();
  const ripple = row.locator(".m3-ripple-layer");
  const wave = ripple.locator("[data-phase]");
  await expect(wave).toHaveAttribute("data-phase", "expanding", { timeout: 100 });
  await page.mouse.up();
  await expect(checkbox).toBeChecked();

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("compare-list-item-selected.png"), fullPage: true });
  }
});

test("Checkbox applique le focus Material 3 par couche d'opacité sans anneau alternatif", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/comparer", { waitUntil: "networkidle", timeout: 30_000 });

  const checkbox = page.getByRole("checkbox").first();
  await expect(checkbox).toBeVisible();
  const restingBorder = await checkbox.evaluate((element) =>
    getComputedStyle(element.nextElementSibling).borderTopColor
  );

  await page.keyboard.press("Tab");
  await checkbox.focus();
  await expect.poll(() => checkbox.evaluate((element) => element.matches(":focus-visible")))
    .toBe(true);

  const focusState = await checkbox.evaluate((element) => {
    const root = element.parentElement;
    return {
      token: Number.parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue("--md-sys-state-focus-state-layer-opacity")
        .trim()) / 100,
      opacity: Number.parseFloat(getComputedStyle(root, "::before").opacity),
      border: getComputedStyle(element.nextElementSibling).borderTopColor,
      extraRingWidth: getComputedStyle(root, "::after").borderTopWidth
    };
  });

  expect(focusState.opacity, "La couche de focus doit utiliser l'opacité du token M3.")
    .toBeCloseTo(focusState.token, 3);
  expect(focusState.border, "Le contour non sélectionné prend la couleur de focus AndroidX.")
    .not.toBe(restingBorder);
  expect(focusState.extraRingWidth, "Aucun anneau optionnel ne doit s'ajouter au focus par opacité.")
    .toBe("0px");

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("checkbox-focus-visible.png") });
  }
});


test("les cartes navigables réservent une cible tactile minimale de 48 px", async ({ page }) => {
  const cases = [
    { path: "/prenoms", selector: "main.page-main a.name-card", label: "cartes du catalogue" },
    { path: "/tendances", selector: "main.page-main ol li a", label: "cartes du classement" },
    { path: "/prenoms/alice", selector: "main.page-main a.name-card", label: "suggestions de fiche" }
  ];

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const current of cases) {
        await page.goto(current.path, { waitUntil: "networkidle", timeout: 30_000 });
      const cards = page.locator(current.selector);
      await expect(cards.first(), `Au moins une carte doit être présente : ${current.label}.`).toBeVisible();

      const targets = await cards.evaluateAll((elements) => elements.map((element) => {
        const bounds = element.getBoundingClientRect();
        return { width: bounds.width, height: bounds.height };
      }));

      expect(targets.length, `Le parcours doit exposer des cartes : ${current.label}.`).toBeGreaterThan(0);
      for (const [index, target] of targets.entries()) {
        expect(target.width, `${current.label} à ${width} px, carte ${index + 1} : largeur minimale de 48 px.`).toBeGreaterThanOrEqual(48);
        expect(target.height, `${current.label} à ${width} px, carte ${index + 1} : hauteur minimale de 48 px.`).toBeGreaterThanOrEqual(48);
      }
    }
  }
});

test("les composants M3 remplacent le contour navigateur par leur indication de focus", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/prenoms/alice", { waitUntil: "networkidle", timeout: 30_000 });

  const returnLink = page.getByRole("link", { name: "Retour au catalogue", exact: true });
  await page.keyboard.press("Tab");
  await returnLink.focus();
  await expect.poll(() => returnLink.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
  const buttonFocus = await returnLink.evaluate((element) => ({
    outline: getComputedStyle(element).outlineStyle,
    token: Number.parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue("--md-sys-state-focus-state-layer-opacity").trim()) / 100,
    opacity: Number.parseFloat(getComputedStyle(element, "::after").opacity)
  }));
  expect(buttonFocus.outline, "Le TextButton ne doit pas cumuler l'outline global et sa couche M3.").toBe("none");
  expect(buttonFocus.opacity, "Le TextButton utilise l'opacité de focus M3.").toBeCloseTo(buttonFocus.token, 3);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("text-button-retour-catalogue-focus-visible.png") });
  }

  await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });
  const search = page.locator('input[type="search"]').first();
  await search.fill("Alice");
  const clearSearch = page.getByRole("button", { name: "Effacer : rechercher un prénom", exact: true });
  await page.keyboard.press("Tab");
  await clearSearch.focus();
  await expect.poll(() => clearSearch.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
  const iconButtonFocus = await clearSearch.evaluate((element) => ({
    outline: getComputedStyle(element).outlineStyle,
    token: Number.parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue("--md-sys-state-focus-state-layer-opacity").trim()) / 100,
    opacity: Number.parseFloat(getComputedStyle(element, "::after").opacity)
  }));
  expect(iconButtonFocus.outline, "L'IconButton ne doit pas afficher le contour navigateur.").toBe("none");
  expect(iconButtonFocus.opacity, "L'IconButton utilise l'opacité de focus M3.").toBeCloseTo(iconButtonFocus.token, 3);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("icon-button-effacer-recherche-focus-visible.png") });
  }

  const filterChip = page.locator("button[aria-pressed]").first();
  await filterChip.focus();
  await expect.poll(() => filterChip.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
  await expect(filterChip, "FilterChip ne doit pas afficher le contour navigateur.").toHaveCSS("outline-style", "none");

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("filter-chip-focus-visible.png") });
  }

  const navigationItem = page.getByRole("link", { name: "Explorer", exact: true });
  await navigationItem.focus();
  await expect.poll(() => navigationItem.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
  await expect(navigationItem, "NavigationDestination ne doit pas afficher le contour navigateur.").toHaveCSS("outline-style", "none");
  const navigationFocus = await navigationItem.locator(".navigation-item-indicator").evaluate((element) => ({
    stateLayer: getComputedStyle(element, "::after").backgroundColor,
    reducedMotionDurations: getComputedStyle(element, "::before").transitionDuration
  }));
  expect(navigationFocus.stateLayer).not.toBe("rgba(0, 0, 0, 0)");
  expect(navigationFocus.reducedMotionDurations.split(",").every((duration) =>
    Number.parseFloat(duration) * 1000 <= 0.01
  )).toBe(true);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("navigation-item-focus-visible.png") });
  }
});

test("les titres de page et la hiérarchie Tendances rendent les rôles M3 attendus", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/tendances", { waitUntil: "networkidle", timeout: 30_000 });

  const trendsTitle = page.locator("main.page-main h1").first();
  await expect(trendsTitle).toHaveCSS("font-size", "32px");
  await expect(trendsTitle).toHaveCSS("font-weight", "400");
  await expect(trendsTitle).toHaveCSS("line-height", "40px");
  const trackingState = await trendsTitle.evaluate((element) => ({
    token: getComputedStyle(document.documentElement)
      .getPropertyValue("--md-sys-typescale-headline-large-tracking")
      .trim(),
    computed: getComputedStyle(element).letterSpacing
  }));
  expect(trackingState.token, "Le token Headline Large doit survivre à la compilation CSS avec son unité.")
    .toBe("0px");
  // CSS Text 3 conserve la sérialisation historique "normal" pour un letter-spacing nul.
  expect(trackingState.computed, "Le tracking nul doit être résolu à zéro (CSSOM : normal).")
    .toBe("normal");

  const sectionTitle = page.getByRole("heading", { level: 2, name: "Prénoms féminins" });
  await expect(sectionTitle).toHaveCSS("font-size", "22px");
  await expect(sectionTitle).toHaveCSS("font-weight", "400");
  await expect(sectionTitle).toHaveCSS("line-height", "28px");

  const rank = page.locator("main.page-main ol li span").first();
  await expect(rank).toHaveCSS("font-size", "14px");
  await expect(rank).toHaveCSS("font-weight", "500");
  const rankedName = page.locator("main.page-main ol li strong").first();
  await expect(rankedName).toHaveCSS("font-size", "16px");
  await expect(rankedName).toHaveCSS("font-weight", "500");

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("typography-tendances-mobile-compact.png"), fullPage: true });
  }

  await page.goto("/compte", { waitUntil: "networkidle", timeout: 30_000 });
  const accountTitle = page.locator("main.page-main h1").first();
  await expect(accountTitle).toHaveCSS("font-size", "32px");
  await expect(accountTitle).toHaveCSS("font-weight", "400");
  await expect(accountTitle).toHaveCSS("line-height", "40px");
});


test("la page Compte centre son formulaire dans la largeur réellement disponible", async ({ page }) => {
  for (const viewport of [
    { name: "mobile-etroit", width: 320, height: 740 },
    { name: "mobile", width: 390, height: 844 },
    { name: "medium", width: 600, height: 900 },
    { name: "expanded", width: 840, height: 900 },
    { name: "desktop", width: 1280, height: 900 }
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto("/compte", { waitUntil: "domcontentloaded", timeout: 30_000 });
    expect(response?.status(), "HTTP Compte en " + viewport.name).toBeLessThan(400);
    const container = page.getByTestId("account-container");
    const panel = container.locator("section").first();
    await expect(panel).toBeVisible();
    const geometry = await page.evaluate(() => {
      const containerElement = document.querySelector('[data-testid="account-container"]');
      const panelElement = containerElement?.querySelector("section");
      const titleElement = containerElement?.querySelector(":scope > header > h1");
      if (!containerElement || !panelElement || !titleElement) throw new Error("Composition de compte incomplète.");
      const containerBounds = containerElement.getBoundingClientRect();
      const panelBounds = panelElement.getBoundingClientRect();
      const titleBounds = titleElement.getBoundingClientRect();
      return {
        panelWidth: panelBounds.width,
        formWidth: panelElement.querySelector("form")?.getBoundingClientRect().width ?? 0,
        submitWidth: panelElement.querySelector("form button[type='submit']")?.getBoundingClientRect().width ?? 0,
        panelCenter: panelBounds.left + panelBounds.width / 2,
        containerCenter: containerBounds.left + containerBounds.width / 2,
        titleLeft: titleBounds.left,
        panelLeft: panelBounds.left,
        titleWidth: titleBounds.width
      };
    });
    expect(geometry.panelWidth, "Largeur du formulaire en " + viewport.name).toBeLessThanOrEqual(400);
    expect(geometry.panelWidth, "Formulaire visible en " + viewport.name).toBeGreaterThan(0);
    expect(Math.abs(geometry.formWidth - geometry.submitWidth), "Action principale pleine largeur en " + viewport.name).toBeLessThan(1);
    expect(Math.abs(geometry.panelCenter - geometry.containerCenter), "Centrage du formulaire en " + viewport.name).toBeLessThan(1);
    expect(Math.abs(geometry.titleLeft - geometry.panelLeft), "Alignement du titre en " + viewport.name).toBeLessThan(1);
    expect(Math.abs(geometry.titleWidth - geometry.panelWidth), "Largeur commune du titre et du formulaire en " + viewport.name).toBeLessThan(1);
  }
});


test("l’inscription reste accessible sans exposer les contraintes techniques", async ({ page }) => {
  const response = await page.goto("/compte?mode=register", { waitUntil: "domcontentloaded", timeout: 30_000 });
  expect(response?.status(), "HTTP inscription").toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Créer un compte", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Créer mon compte", exact: true })).toBeEnabled();
  await expect(page.getByText(/Supabase|SMTP|Preview|adresses de test|essais/)).toHaveCount(0);
});


test("Switch Material 3 expose ses états, sa cible tactile et son nom accessible", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 840, height: 900 });
  const response = await page.goto("/test-fixtures/material3/controls", { waitUntil: "networkidle", timeout: 30_000 });
  expect(response?.status(), "HTTP fixture Switch").toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Switch et TextField", exact: true })).toBeVisible();

  const interactive = page.getByRole("switch", { name: "Activer les notifications" });
  await expect(interactive).toBeVisible();
  await expect(interactive).not.toBeChecked();
  await expect(interactive).toHaveAccessibleDescription("Recevoir les alertes de suivi");

  const bounds = await interactive.boundingBox();
  expect(bounds?.width, "Largeur interactive du Switch").toBe(52);
  expect(bounds?.height, "Cible interactive minimale du Switch").toBe(48);

  const track = interactive.locator("xpath=following-sibling::span[1]");
  const thumb = track.locator(":scope > span");
  await interactive.focus();
  await interactive.press("Space");
  await expect(interactive).toBeFocused();
  await expect(interactive).toBeChecked();

  const pressedBounds = await interactive.boundingBox();
  if (!pressedBounds) throw new Error("La cible du Switch n'a pas de géométrie.");
  await page.mouse.move(pressedBounds.x + pressedBounds.width / 2, pressedBounds.y + pressedBounds.height / 2);
  await page.mouse.down();
  await expect(thumb).toHaveCSS("width", "28px");
  await page.mouse.up();
  await expect(interactive).not.toBeChecked();
  await expect.poll(() => thumb.evaluate((element) => getComputedStyle(element).width)).toBe("16px");
  await expect.poll(() => thumb.evaluate((element) => getComputedStyle(element).left)).toBe("8px");

  const disabledUnchecked = page.getByRole("switch", { name: "Préférence désactivée" });
  const disabledChecked = page.getByRole("switch", { name: "Préférence verrouillée" });
  await expect(disabledUnchecked).toBeDisabled();
  await expect(disabledUnchecked).not.toBeChecked();
  await expect(disabledChecked).toBeDisabled();
  await expect(disabledChecked).toBeChecked();

  for (const width of [320, 390, 600, 840, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/test-fixtures/material3/controls", { waitUntil: "networkidle", timeout: 30_000 });
    await page.evaluate(() => window.scrollTo({ left: 0, top: 0 }));
    const overflow = await page.evaluate(() => {
      const hasOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
      const elements = hasOverflow ? Array.from(document.querySelectorAll("*")).map((element) => {
        const bounds = element.getBoundingClientRect();
        return { tag: element.tagName, className: typeof element.className === "string" ? element.className : "", right: Math.round(bounds.right), width: Math.round(bounds.width), scrollWidth: element.scrollWidth };
      }).filter((element) => element.right > window.innerWidth + 1) : [];
      return {
        hasOverflow,
        scrollX: window.scrollX,
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        elements
      };
    });
    expect(overflow.hasOverflow, "Débordement à " + width + " px : " + JSON.stringify(overflow)).toBe(false);
    const target = await interactive.boundingBox();
    expect(target?.width, "Largeur Switch à " + width + " px").toBe(52);
    expect(target?.height, "Cible Switch à " + width + " px").toBe(48);
  }

  await page.emulateMedia({ colorScheme: "light" });
  await page.mouse.move(0, 0);
  await page.reload({ waitUntil: "networkidle", timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => matchMedia("(prefers-color-scheme: light)").matches)).toBe(true);
  const lightScreenshot = await page.screenshot({ fullPage: true });
  await testInfo.attach("switch-material3-light", { body: lightScreenshot, contentType: "image/png" });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.mouse.move(0, 0);
  await page.reload({ waitUntil: "networkidle", timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)).toBe(true);
  const darkScreenshot = await page.screenshot({ fullPage: true });
  await testInfo.attach("switch-material3-dark", { body: darkScreenshot, contentType: "image/png" });
});

test("Switch et TextField exposent leurs états M3 sur les vrais contrôles", async ({ page }, testInfo) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 840, height: 1000 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await page.goto("/test-fixtures/material3/controls", { waitUntil: "networkidle", timeout: 30_000 });

  const switchInput = page.getByRole("switch", { name: "Activer les notifications" });
  await expect(switchInput).not.toBeChecked();
  await switchInput.focus();
  await expect(switchInput).toBeFocused();
  const switchTrack = switchInput.locator("xpath=following-sibling::span[1]");
  await expect.poll(() => switchTrack.evaluate((element) => getComputedStyle(element, "::after").opacity)).toBe("1");
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("switch-focus-light.png"), fullPage: true });
  }
  const switchRippleLayer = switchInput.locator("xpath=..").locator(".m3-ripple-layer");
  await page.keyboard.down("Space");
  await expect(switchRippleLayer, "Le ripple du Switch doit être rendu dans la poignée.").toBeVisible();
  const switchThumb = switchInput.locator("xpath=following-sibling::span[1]/span");
  const [layerBounds, thumbBounds] = await Promise.all([
    switchRippleLayer.boundingBox(),
    switchThumb.boundingBox()
  ]);
  expect(layerBounds?.x).toBe(thumbBounds?.x);
  expect(layerBounds?.y).toBe(thumbBounds?.y);
  expect(layerBounds?.width).toBe(thumbBounds?.width);
  expect(layerBounds?.height).toBe(thumbBounds?.height);
  const pressedThumbColor = await switchThumb.evaluate((element) => getComputedStyle(element).backgroundColor);
  const expectedPressedColor = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.setProperty("background-color", "var(--md-sys-color-on-surface-variant)");
    document.body.append(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  });
  expect(pressedThumbColor).toBe(expectedPressedColor);
  const switchWave = switchRippleLayer.locator("[data-released]");
  const rippleOrigin = await switchWave.evaluate((element) => ({
    x: getComputedStyle(element).getPropertyValue("--ripple-x").trim(),
    y: getComputedStyle(element).getPropertyValue("--ripple-y").trim()
  }));
  expect(rippleOrigin).toEqual({ x: "50%", y: "50%" });
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("switch-ripple-pressed.png"), fullPage: true });
  }
  await page.keyboard.up("Space");
  await expect(switchInput).toBeChecked();
  await expect.poll(() => switchThumb.evaluate((element) => getComputedStyle(element).width)).toBe("24px");
  await expect.poll(() => switchThumb.evaluate((element) => getComputedStyle(element).left)).toBe("24px");
  await expect(switchRippleLayer).toHaveCount(0, { timeout: 1_000 });

  await expect(page.getByRole("switch", { name: "Préférence désactivée" })).toBeDisabled();
  await expect(page.getByRole("switch", { name: "Préférence verrouillée" })).toBeDisabled();
  await expect(page.getByRole("switch", { name: "Préférence verrouillée" })).toBeChecked();

  const filled = page.getByRole("textbox", { name: "Nom du prénom" });
  const filledContainer = filled.locator("xpath=..");
  await filled.focus();
  await expect(filled).toBeFocused();
  await expect.poll(
    () => filledContainer.evaluate((element) => {
      const progress = Number(element.style.getPropertyValue("--text-field-label-progress"));
      return progress > 0 && progress < 1;
    }),
    { intervals: [1, 5, 10], timeout: 1_000 }
  ).toBe(true);
  await expectFilledTextPositionTracksLabel(filled, "Filled pendant FastSpatial");
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("textfield-spring-intermediate.png"), fullPage: true });
  }
  const filledLabel = filledContainer.locator("label");
  await expect.poll(() => filledLabel.evaluate((element) => getComputedStyle(element).fontSize))
    .toBe("12px");
  await expect.poll(() => filledContainer.evaluate((element) => element.style.getPropertyValue("--text-field-label-progress")))
    .toBe("1");
  await expectFilledTextPositionTracksLabel(filled, "Filled stabilisé clair");
  await expect.poll(() => filledContainer.evaluate((element) => element.style.getPropertyValue("--text-field-indicator-width")))
    .toBe("2px");
  await expect.poll(() => filled.evaluate((element) => getComputedStyle(element.parentElement).borderBottomWidth))
    .toBe("2px");
  await filled.fill("Alice");
  await expectTextFieldLabelSeparated(filled, "TextField filled clair");
  await filled.fill("");
  await filled.blur();
  await expect.poll(() => filledLabel.evaluate((element) => getComputedStyle(element).fontSize))
    .toBe("16px");
  await expect.poll(() => filledContainer.evaluate((element) => element.style.getPropertyValue("--text-field-label-progress")))
    .toBe("0");
  await expect.poll(() => filledContainer.evaluate((element) => element.style.getPropertyValue("--text-field-indicator-width")))
    .toBe("1px");

  const outlined = page.getByRole("textbox", { name: "Adresse e-mail" });
  const outlinedContainer = outlined.locator("xpath=..");
  await outlined.focus();
  await expect(outlined).toHaveAttribute("aria-describedby", "outlined-email-supporting-text");
  const outlinedLabel = outlinedContainer.locator("label");
  await expect.poll(() => outlinedLabel.evaluate((element) => getComputedStyle(element).fontSize))
    .toBe("12px");
  await expect.poll(() => outlinedContainer.evaluate((element) => element.style.getPropertyValue("--text-field-label-progress")))
    .toBe("1");
  await expect.poll(() => outlinedContainer.evaluate((element) => element.style.getPropertyValue("--text-field-indicator-width")))
    .toBe("2px");
  await expect.poll(() => outlined.evaluate((element) => getComputedStyle(element.parentElement).borderTopWidth))
    .toBe("2px");
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("textfield-outlined-focus-light.png"), fullPage: true });
  }
  await outlined.fill("benjamin@example.com");
  await expectTextFieldLabelSeparated(outlined, "TextField outlined clair");

  const invalid = page.getByRole("textbox", { name: "Adresse invalide" });
  await expect(invalid).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#outlined-error-supporting-text")).toHaveText("Saisissez une adresse e-mail valide.");
  await expect(page.getByRole("textbox", { name: "Champ désactivé" })).toBeDisabled();
  const multiline = page.getByRole("textbox", { name: "Description" });
  await expect(multiline).toBeVisible();
  await expect(multiline).toHaveCSS("resize", "none");

  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  await page.mouse.move(0, 0);
  await page.reload({ waitUntil: "networkidle", timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)).toBe(true);
  const darkSurfaces = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.setProperty("background-color", "var(--md-sys-color-surface)");
    document.body.append(probe);
    const surface = getComputedStyle(probe).backgroundColor;
    probe.style.setProperty("background-color", "var(--md-sys-color-surface-container-highest)");
    const surfaceContainerHighest = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const card = document.querySelector('[data-testid="textfield-fixture"]');
    const filledContainer = document.querySelector("#filled-name")?.parentElement;
    if (!card || !filledContainer) throw new Error("Les surfaces TextField du diagnostic sont absentes.");
    return {
      surface,
      surfaceContainerHighest,
      card: getComputedStyle(card).backgroundColor,
      filled: getComputedStyle(filledContainer).backgroundColor
    };
  });
  expect(darkSurfaces.card).toBe(darkSurfaces.surface);
  expect(darkSurfaces.filled).toBe(darkSurfaces.surfaceContainerHighest);

  const darkSwitch = page.getByRole("switch", { name: "Activer les notifications" });
  await darkSwitch.check();
  const darkThumb = darkSwitch.locator("xpath=following-sibling::span[1]/span");
  await expect.poll(() => darkThumb.evaluate((element) => getComputedStyle(element).width)).toBe("24px");
  const darkFilled = page.getByRole("textbox", { name: "Nom du prénom" });
  const darkOutlined = page.getByRole("textbox", { name: "Adresse e-mail" });
  const darkFilledContainer = darkFilled.locator("xpath=..");
  await darkFilled.focus();
  await expect.poll(
    () => darkFilledContainer.evaluate((element) => {
      const progress = Number(element.style.getPropertyValue("--text-field-label-progress"));
      return progress > 0 && progress < 1;
    }),
    { intervals: [1, 5, 10], timeout: 1_000 }
  ).toBe(true);
  await expectFilledTextPositionTracksLabel(darkFilled, "Filled pendant FastSpatial sombre");
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("textfield-filled-dark-transition.png"), fullPage: true });
  }
  await expect.poll(() => darkFilledContainer.evaluate((element) => element.style.getPropertyValue("--text-field-label-progress"))).toBe("1");
  await expectTextFieldLabelSeparated(darkFilled, "TextField filled sombre");
  await expectFilledTextPositionTracksLabel(darkFilled, "Filled stabilisé sombre");
  await darkFilled.fill("Alice");
  await darkOutlined.fill("benjamin@example.com");
  await expectTextFieldLabelSeparated(darkOutlined, "TextField outlined sombre");
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("switch-textfield-dark.png"), fullPage: true });
  }

  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await darkSwitch.uncheck();
  await expect.poll(() => darkThumb.evaluate((element) => getComputedStyle(element).width)).toBe("16px");
  await expect.poll(() => darkThumb.evaluate((element) => getComputedStyle(element).left)).toBe("8px");

  const reducedTextField = page.getByRole("textbox", { name: "Description" });
  const reducedContainer = reducedTextField.locator("xpath=..");
  await reducedTextField.focus();
  await expect.poll(() => reducedContainer.evaluate((element) => element.style.getPropertyValue("--text-field-label-progress")))
    .toBe("1");
  await expect.poll(() => reducedContainer.evaluate((element) => element.style.getPropertyValue("--text-field-indicator-width")))
    .toBe("2px");
  await reducedTextField.blur();
  await expect.poll(() => reducedContainer.evaluate((element) => element.style.getPropertyValue("--text-field-label-progress")))
    .toBe("0");
  await expect.poll(() => reducedContainer.evaluate((element) => element.style.getPropertyValue("--text-field-indicator-width")))
    .toBe("1px");

  await page.setViewportSize({ width: 320, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320);
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("switch-textfield-compact.png"), fullPage: true });
  }
  expect(pageErrors, "Aucune erreur runtime pendant les interactions Switch et TextField").toEqual([]);
});

test("AlertDialog suit le contrat AndroidX et le cycle modal natif", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 840, height: 900 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await page.goto("/test-fixtures/material3/alert-dialog", { waitUntil: "networkidle", timeout: 30_000 });

  const trigger = page.getByRole("button", { name: "Ouvrir le dialogue" });
  await trigger.focus();
  await trigger.click();

  const dialog = page.getByRole("dialog", { name: "Supprimer le compte ?" });
  const confirm = dialog.getByRole("button", { name: "Supprimer" });
  const dismiss = dialog.getByRole("button", { name: "Annuler" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-labelledby", /.+/);
  await expect(dialog).toHaveAttribute("aria-describedby", /.+/);
  await expect.poll(() => dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
  await expect(dialog.getByText(/Cette action est irréversible/)).toBeVisible();
  await expect(confirm).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(dismiss).toBeFocused();
  await trigger.evaluate((element) => element.focus());
  await expect(trigger).not.toBeFocused();
  await expect.poll(() => dialog.evaluate((element) => element.matches(":modal"))).toBe(true);

  const desktopGeometry = await dialog.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return { width: bounds.width, height: bounds.height };
  });
  expect(desktopGeometry.width).toBeGreaterThanOrEqual(280);
  expect(desktopGeometry.width).toBeLessThanOrEqual(560);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("alert-dialog-light-open.png") });
  }

  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByTestId("dialog-result")).toHaveText("Action annulée");
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(1, 1);
  await expect(dialog).not.toBeVisible();
  await expect(page.getByTestId("dialog-result")).toHaveText("Action annulée");

  await trigger.click();
  await expect(dialog).toBeVisible();
  await confirm.click();
  await expect(dialog).not.toBeVisible();
  await expect(page.getByTestId("dialog-result")).toHaveText("Action confirmée");

  for (const viewport of [
    { width: 320, height: 740 },
    { width: 390, height: 844 },
    { width: 600, height: 900 },
    { width: 840, height: 900 },
    { width: 1280, height: 900 }
  ]) {
    await page.setViewportSize(viewport);
    await trigger.click();
    await expect(dialog).toBeVisible();
    const geometry = await dialog.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return {
        width: bounds.width,
        left: bounds.left,
        right: bounds.right,
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth
      };
    });
    expect(geometry.width).toBeGreaterThanOrEqual(Math.min(280, viewport.width - 32));
    expect(geometry.width).toBeLessThanOrEqual(Math.min(560, viewport.width - 32));
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);

    if (viewport.width === 320 && process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
      await page.screenshot({ path: testInfo.outputPath("alert-dialog-compact-open.png") });
    }

    await dismiss.click();
    await expect(dialog).not.toBeVisible();
  }

  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  await trigger.click();
  await expect(dialog).toBeVisible();
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("alert-dialog-dark-open.png") });
  }
  await dismiss.click();
  await expect(dialog).not.toBeVisible();
});

test("SearchBar respecte le contrat replié AndroidX et ses états Web", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 840, height: 900 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await page.goto("/test-fixtures/material3/search-bar", { waitUntil: "networkidle", timeout: 30_000 });

  const searchbox = page.getByRole("searchbox", { name: "Rechercher un prénom" });
  const container = searchbox.locator("xpath=..");
  const nextButton = page.getByRole("button", { name: "Bouton suivant" });

  await expect(searchbox).toBeVisible();
  await expect(searchbox).toHaveAttribute("type", "search");
  await expect(searchbox).toHaveAttribute("enterkeyhint", "search");
  await expect(searchbox).toHaveAttribute("autocapitalize", "none");
  await expect(searchbox).toHaveAttribute("autocomplete", "off");

  await nextButton.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(searchbox).toBeFocused();
  await expect.poll(() => searchbox.evaluate((element) => getComputedStyle(element).outlineWidth)).toBe("0px");
  await expect.poll(() => searchbox.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("none");
  await expect.poll(() => container.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("none");

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("search-bar-light-focused.png") });
  }

  await searchbox.fill("Alice");
  const clearButton = page.getByRole("button", { name: "Effacer : rechercher un prénom" });
  await expect(clearButton).toBeVisible();
  await expect(page.getByTestId("search-query")).toHaveText("Alice");
  await clearButton.click();
  await expect(searchbox).toHaveValue("");
  await expect(searchbox).toBeFocused();
  await expect(clearButton).not.toBeVisible();
  await expect(page.getByTestId("search-query")).toHaveText("Aucune recherche");

  for (const viewport of [
    { width: 320, height: 740 },
    { width: 390, height: 844 },
    { width: 600, height: 900 },
    { width: 840, height: 900 },
    { width: 1280, height: 900 }
  ]) {
    await page.setViewportSize(viewport);
    const geometry = await container.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return {
        width: bounds.width,
        left: bounds.left,
        right: bounds.right,
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth
      };
    });
    expect(geometry.width).toBeGreaterThan(0);
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
    if (viewport.width === 320 && process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
      await page.screenshot({ path: testInfo.outputPath("search-bar-compact.png") });
    }
  }

  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  await searchbox.focus();
  await expect(searchbox).toBeFocused();
  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({ path: testInfo.outputPath("search-bar-dark-focused.png") });
  }
});


test("la trajectoire temporelle du ripple respecte les durées AndroidX", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });

  const initialChip = page.locator('button[aria-pressed="false"]').first();
  const chipLabel = await initialChip.innerText();
  const chip = page.getByRole("button", { name: chipLabel, exact: true });
  await expect(chip).toHaveCount(1);
  await expect(chip).toBeVisible();
  const bounds = await chip.boundingBox();
  if (!bounds) throw new Error("La FilterChip doit être visible.");

  await page.mouse.move(bounds.x + bounds.width * 0.18, bounds.y + bounds.height / 2);
  await page.mouse.down();

  const layer = chip.locator(":scope > .m3-ripple-layer");
  const wave = layer.locator("[data-phase]");
  await expect(layer).toBeVisible();

  const expanding = await chip.evaluate((element) => {
    const layerElement = element.querySelector(".m3-ripple-layer");
    const waveElement = layerElement?.querySelector("[data-phase]");
    const circle = waveElement?.firstElementChild;
    const fill = circle?.firstElementChild;
    if (!layerElement || !waveElement || !circle || !fill) {
      throw new Error("Le ripple doit exposer sa couche, son onde, son cercle et son remplissage.");
    }

    const waveAnimation = waveElement.getAnimations().find((animation) => animation.effect?.target === waveElement);
    const radiusAnimation = circle.getAnimations().find((animation) => animation.effect?.target === circle);
    const fadeInAnimation = fill.getAnimations().find((animation) => animation.effect?.target === fill);
    if (!waveAnimation || !radiusAnimation || !fadeInAnimation) {
      throw new Error("Les trois animations CSS du ripple doivent être actives.");
    }
    const animations = [waveAnimation, radiusAnimation, fadeInAnimation];
    animations.forEach((animation) => {
      animation.pause();
      animation.currentTime = 30;
    });
    const layerBounds = layerElement.getBoundingClientRect();
    const waveBounds = waveElement.getBoundingClientRect();
    const circleBounds = circle.getBoundingClientRect();
    const waveStyle = getComputedStyle(waveElement);
    const pressedOpacity = Number.parseFloat(getComputedStyle(element).getPropertyValue("--md-sys-state-pressed-state-layer-opacity")) / 100;

    return {
      timings: [
        {
          duration: Number.parseFloat(getComputedStyle(waveElement).animationDuration) * 1000,
          easing: getComputedStyle(waveElement).animationTimingFunction
        },
        {
          duration: Number.parseFloat(getComputedStyle(circle).animationDuration) * 1000,
          easing: getComputedStyle(circle).animationTimingFunction
        },
        {
          duration: Number.parseFloat(getComputedStyle(fill).animationDuration) * 1000,
          easing: getComputedStyle(fill).animationTimingFunction
        }
      ],
      originX: Number.parseFloat(waveStyle.getPropertyValue("--ripple-x")),
      originY: Number.parseFloat(waveStyle.getPropertyValue("--ripple-y")),
      centerX: waveBounds.left - layerBounds.left,
      centerY: waveBounds.top - layerBounds.top,
      targetCenterX: layerBounds.width / 2,
      targetCenterY: layerBounds.height / 2,
      circleWidth: circleBounds.width,
      startWidth: Number.parseFloat(waveStyle.getPropertyValue("--ripple-start-radius")) * 2,
      endWidth: Number.parseFloat(waveStyle.getPropertyValue("--ripple-end-radius")) * 2,
      opacity: Number(getComputedStyle(fill).opacity),
      pressedOpacity,
      layerOverflow: getComputedStyle(layerElement).overflow,
      layerWidth: layerBounds.width,
      targetWidth: element.getBoundingClientRect().width
    };
  });

  expect(expanding.timings).toEqual([
    { duration: 225, easing: "linear" },
    { duration: 225, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
    { duration: 75, easing: "linear" }
  ]);
  expect(expanding.circleWidth).toBeGreaterThan(expanding.startWidth);
  expect(expanding.circleWidth).toBeLessThan(expanding.endWidth);
  expect(Math.abs(expanding.centerX - (expanding.originX + (expanding.targetCenterX - expanding.originX) * 30 / 225)))
    .toBeLessThan(1);
  expect(Math.abs(expanding.centerY - (expanding.originY + (expanding.targetCenterY - expanding.originY) * 30 / 225)))
    .toBeLessThan(1);
  expect(Math.abs(expanding.opacity - expanding.pressedOpacity * 0.4)).toBeLessThan(0.01);
  expect(expanding.layerOverflow).toBe("hidden");
  expect(expanding.layerWidth).toBe(expanding.targetWidth);

  await page.mouse.up();
  await expect(wave).toHaveAttribute("data-released", "true");
  const earlyRelease = await chip.evaluate((element) => {
    const waveElement = element.querySelector(".m3-ripple-layer > [data-phase]");
    const circle = waveElement?.firstElementChild;
    const fill = circle?.firstElementChild;
    if (!waveElement || !circle || !fill) throw new Error("Le ripple relâché doit rester visible pendant son expansion.");
    return {
      phase: waveElement.getAttribute("data-phase"),
      circleWidth: circle.getBoundingClientRect().width,
      opacity: Number(getComputedStyle(fill).opacity),
      pressedOpacity: Number.parseFloat(getComputedStyle(element).getPropertyValue("--md-sys-state-pressed-state-layer-opacity")) / 100
    };
  });
  expect(earlyRelease.phase).toBe("expanding");
  expect(earlyRelease.circleWidth).toBeCloseTo(expanding.circleWidth, 1);
  expect(earlyRelease.opacity).toBeCloseTo(earlyRelease.pressedOpacity, 2);

  await chip.evaluate((element) => {
    const waveElement = element.querySelector(".m3-ripple-layer > [data-phase]");
    const circle = waveElement?.firstElementChild;
    const waveAnimation = waveElement?.getAnimations().find((animation) => animation.effect?.target === waveElement);
    const radiusAnimation = circle?.getAnimations().find((animation) => animation.effect?.target === circle);
    if (!waveAnimation || !radiusAnimation) {
      throw new Error("Les animations de position et de rayon doivent rester actives après le relâchement.");
    }
    waveAnimation.play();
    radiusAnimation.play();
  });
  await expect(wave, "Le relâchement précoce doit attendre la fin de l'expansion.").toHaveAttribute("data-phase", "releasing", { timeout: 1_000 });

  const released = await chip.evaluate((element) => {
    const layerElement = element.querySelector(".m3-ripple-layer");
    const waveElement = layerElement?.querySelector("[data-phase]");
    const circle = waveElement?.firstElementChild;
    const fill = circle?.firstElementChild;
    if (!layerElement || !waveElement || !circle || !fill) throw new Error("Le ripple doit rester présent pendant sa disparition.");
    const fade = fill.getAnimations().find((animation) => animation.effect?.target === fill);
    if (!fade) throw new Error("La disparition du ripple doit exposer son animation CSS.");
    fade.pause();
    fade.currentTime = 75;
    const layerBounds = layerElement.getBoundingClientRect();
    const waveBounds = waveElement.getBoundingClientRect();
    return {
      centerX: waveBounds.left - layerBounds.left,
      centerY: waveBounds.top - layerBounds.top,
      targetCenterX: layerBounds.width / 2,
      targetCenterY: layerBounds.height / 2,
      circleWidth: circle.getBoundingClientRect().width,
      endWidth: Number.parseFloat(getComputedStyle(waveElement).getPropertyValue("--ripple-end-radius")) * 2,
      fadeDuration: fade.effect?.getTiming().duration,
      fadeEasing: fade.effect?.getTiming().easing,
      opacity: Number(getComputedStyle(fill).opacity),
      pressedOpacity: Number.parseFloat(getComputedStyle(element).getPropertyValue("--md-sys-state-pressed-state-layer-opacity")) / 100
    };
  });
  expect(released.centerX).toBeCloseTo(released.targetCenterX, 1);
  expect(released.centerY).toBeCloseTo(released.targetCenterY, 1);
  expect(released.circleWidth).toBeCloseTo(released.endWidth, 1);
  expect(released.fadeDuration).toBe(150);
  expect(released.fadeEasing).toBe("linear");
  expect(Math.abs(released.opacity - released.pressedOpacity * 0.5)).toBeLessThan(0.01);

  await chip.evaluate((element) => {
    const waveElement = element.querySelector(".m3-ripple-layer > [data-phase]");
    const circle = waveElement?.firstElementChild;
    const fill = circle?.firstElementChild;
    const fade = fill?.getAnimations().find((animation) => animation.effect?.target === fill);
    if (!fade) throw new Error("L'animation de disparition doit être active.");
    fade.play();
  });
  await expect(layer).toHaveCount(0, { timeout: 1_000 });
});

test("NavigationBar et NavigationRail conservent sélection et focus en thème sombre", async ({ page }, testInfo) => {
  const viewports = [
    { width: 390, height: 844, shell: ".navigation-bar", hiddenShell: ".navigation-rail", screenshot: "navigation-bar-dark-focus.png" },
    { width: 1280, height: 900, shell: ".navigation-rail", hiddenShell: ".navigation-bar", screenshot: "navigation-rail-dark-focus.png" }
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
    await page.goto("/prenoms", { waitUntil: "networkidle", timeout: 30_000 });

    expect(await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)).toBe(true);
    await expect(page.locator(viewport.shell)).toBeVisible();
    await expect(page.locator(viewport.hiddenShell)).toHaveCSS("display", "none");

    const active = page.locator(`${viewport.shell} a.navigation-item[href="/prenoms"]`);
    const inactive = page.locator(`${viewport.shell} a.navigation-item[href="/favoris"]`);
    await expect(active).toHaveAttribute("aria-current", "page");
    await expect(inactive).not.toHaveAttribute("aria-current", "page");

    const expectedColors = await page.locator("body").evaluate((element) => {
      const label = document.createElement("span");
      const icon = document.createElement("span");
      label.style.color = "var(--md-sys-color-secondary)";
      icon.style.color = "var(--md-sys-color-on-secondary-container)";
      element.append(label, icon);
      const colors = {
        label: getComputedStyle(label).color,
        icon: getComputedStyle(icon).color
      };
      label.remove();
      icon.remove();
      return colors;
    });

    await expect(active.locator(".navigation-item-label")).toHaveCSS("color", expectedColors.label);
    await expect(active.locator(".navigation-item-indicator")).toHaveCSS("color", expectedColors.icon);

    const expectedRippleAndStateColors = await page.locator("body").evaluate((element) => {
      const ripple = document.createElement("span");
      const hover = document.createElement("span");
      const focus = document.createElement("span");
      ripple.style.color = "var(--md-sys-color-on-surface)";
      hover.style.backgroundColor = "color-mix(in srgb, var(--md-sys-color-on-surface) var(--md-sys-state-hover-state-layer-opacity), transparent)";
      focus.style.backgroundColor = "color-mix(in srgb, var(--md-sys-color-on-surface) var(--md-sys-state-focus-state-layer-opacity), transparent)";
      element.append(ripple, hover, focus);
      const colors = {
        ripple: getComputedStyle(ripple).color,
        hover: getComputedStyle(hover).backgroundColor,
        focus: getComputedStyle(focus).backgroundColor
      };
      ripple.remove();
      hover.remove();
      focus.remove();
      return colors;
    });

    await expect(active.locator(".navigation-item-indicator > .m3-ripple-layer")).toHaveCSS("color", expectedRippleAndStateColors.ripple);
    await expect(inactive.locator(".navigation-item-indicator > .m3-ripple-layer")).toHaveCSS("color", expectedRippleAndStateColors.ripple);

    const inactiveBounds = await inactive.boundingBox();
    if (!inactiveBounds) throw new Error("La destination inactive doit rester visible pour le focus.");
    await page.mouse.move(inactiveBounds.x + inactiveBounds.width / 2, inactiveBounds.y + inactiveBounds.height / 2);
    if (viewport.shell === ".navigation-rail") {
      const hoverLayer = await inactive.locator(".navigation-item-indicator").evaluate((element) =>
        getComputedStyle(element, "::after").backgroundColor
      );
      expect(hoverLayer).toBe(expectedRippleAndStateColors.hover);
    }

    await page.mouse.move(0, 0);
    await active.focus();
    await page.keyboard.press("Tab");
    await expect(inactive).toBeFocused();
    await expect.poll(() => inactive.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
    await expect(inactive).toHaveCSS("outline-style", "none");
    const focusLayer = await inactive.locator(".navigation-item-indicator").evaluate((element) =>
      getComputedStyle(element, "::after").backgroundColor
    );
    expect(focusLayer).toBe(expectedRippleAndStateColors.focus);

    if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
      await page.screenshot({ path: testInfo.outputPath(viewport.screenshot) });
    }
  }
});
