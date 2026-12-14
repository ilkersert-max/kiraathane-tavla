import { test, expect } from "../fixtures/base";
import { HomePage } from "../pages/HomePage";

test.describe("Ustalık görevleri", () => {
  test("günün üç görevi ve seviye kartı görünür @smoke", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.getByRole("button", { name: /Ustalık Görevleri/ }).click();

    await expect(page.getByText("Görevler", { exact: true })).toBeVisible();
    const screen = page.getByTestId("missions-screen");
    await expect(screen.getByText("Bugün", { exact: true })).toBeVisible();

    // Günlük üç görev: 01, 02, 03 numaraları.
    for (const index of ["01", "02", "03"]) {
      await expect(screen.getByText(index, { exact: true })).toBeVisible();
    }

    // Seviye + XP özeti ve gün bonusu.
    await expect(screen.getByText(/sonraki seviyeye/i)).toBeVisible();
    await expect(page.getByText(/Günü tamamla|Gün tamamlandı/)).toBeVisible();
  });
});
