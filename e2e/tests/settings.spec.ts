import { test, expect } from "../fixtures/base";
import { HomePage } from "../pages/HomePage";

test.describe("Ayarlar", () => {
  test("anahtar değişimi sayfa yenilemede kalıcı @smoke", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await home.openSettings();

    const sw = page.getByRole("switch", { name: "Titreşim" });
    // RN Web Switch, aria-checked yerine input checked durumu kullanır.
    await expect(sw).toBeChecked();

    await sw.click();
    await expect(sw).not.toBeChecked();

    await page.reload();
    await expect(page.getByRole("switch", { name: "Titreşim" })).not.toBeChecked();
  });

  test("tema seçimi kalıcı ve zemine uygulanır @smoke", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await home.openSettings();

    const background = () =>
      page
        .getByTestId("settings-screen")
        .evaluate((el) => getComputedStyle(el).backgroundColor);

    // Varsayılan A-gece (Kulüp) teması: ceviz zemin.
    await expect.poll(background).toBe("rgb(27, 17, 10)");

    await page.getByRole("button", { name: "Gündüz" }).click();
    // Gündüz teması: krem zemin.
    await expect.poll(background).toBe("rgb(244, 235, 217)");

    await page.reload();
    await expect.poll(background).toBe("rgb(244, 235, 217)");
  });
});
