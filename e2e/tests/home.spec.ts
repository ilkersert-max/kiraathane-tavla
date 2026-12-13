import { test, expect } from "../fixtures/base";
import { HomePage } from "../pages/HomePage";

test.describe("Ana ekran", () => {
  test("yükleniyor, modlar görünür, kaydırma yok @smoke", async ({ page }, testInfo) => {
    const home = new HomePage(page);
    await home.goto();

    await expect(page.getByRole("button", { name: /İki Kişilik/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Usta Pozisyonları/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Ayarlar/ }).first()).toBeVisible();

    if (testInfo.project.name === "desktop-chromium") {
      await home.expectNoVerticalScroll();
    }
  });
});
