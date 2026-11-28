import { expect, test } from "@playwright/test";

async function pressAndInspectRipple(page, target, testInfo, screenshotName, waitForRelease) {
  await target.scrollIntoViewIfNeeded();
  const bounds = await target.boundingBox();
  if (!bounds) throw new Error(`La cible interactive ${screenshotName} doit être visible.`);

  await page.mouse.move(bounds.x + bounds.width * 0.18, bounds.y + bounds.height / 2);
  await page.mouse.down();

  const layer = target.locator(":scope > .m3-ripple-layer");
  await expect(layer, `Ripple présent sur ${screenshotName}`).toBeVisible();

  const wave = layer.locator("[data-phase='expanding']");
  const circle = wave.locator("span").first();
  const fill = circle.locator("span").first();
  await expect(fill, `Onde visible sur ${screenshotName}`).toBeVisible();
  await expect.poll(
    async () => Number(await fill.evaluate((element) => getComputedStyle(element).opacity))
  ).toBeGreaterThan(0.01);

  if (process.env.PLAYWRIGHT_DIAGNOSTICS === "true") {
    await page.screenshot({
      path: testInfo.outputPath(`${screenshotName}-ripple-pressed.png`)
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

test("les boutons, chips et cartes exposent le ripple AndroidX pendant la pression", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.goto("/prenoms/alice", { waitUntil: "domcontentloaded", timeout: 30_000 });
  const returnLink = page.getByRole("link", { name: "Retour au catalogue", exact: true });
  await pressAndInspectRipple(page, returnLink, testInfo, "text-button-retour-catalogue", false);
  await expect(page).toHaveURL(/\/prenoms(?:\?|$)/);

  const search = page.getByRole("searchbox", { name: "Rechercher un prénom" });
  await search.fill("Alice");
  const clearSearch = page.getByRole("button", { name: "Effacer : rechercher un prénom", exact: true });
  await pressAndInspectRipple(page, clearSearch, testInfo, "icon-button-effacer-recherche", false);
  await expect(search).toHaveValue("");

  const filterChip = page.getByRole("button", { name: "Tous", exact: true });
  await pressAndInspectRipple(page, filterChip, testInfo, "filter-chip-tous", true);

  const nameCard = page.locator('a[href^="/prenoms/"]').first();
  await expect(nameCard).toBeVisible();
  await pressAndInspectRipple(page, nameCard, testInfo, "elevated-card-prenom", false);
  await expect(page).toHaveURL(/\/prenoms\/[^/?]+/);
});
