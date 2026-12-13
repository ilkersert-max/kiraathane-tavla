import { test, expect } from "../fixtures/base";
import { HomePage } from "../pages/HomePage";

test.describe("Usta Pozisyonları", () => {
  test("günün bulmacası ve pozisyon kartları görünür @smoke", async ({ page }, testInfo) => {
    const home = new HomePage(page);
    await home.goto();
    await home.openPuzzles();

    await expect(page.getByText("Günün Bulmacası")).toBeVisible();
    // Günün bulmacası: Çözmeye Başla; 3 pozisyon kartı: Çöz.
    await expect(page.getByText("Çözmeye Başla")).toBeVisible();
    await expect(page.getByText("Çöz", { exact: true })).toHaveCount(3);

    if (testInfo.project.name === "desktop-chromium") {
      await home.expectNoVerticalScroll();
    }
  });
});
