import { expect, type Page } from "@playwright/test";

/** Ana ekran (apps/mobile/app/index.tsx) sayfa nesnesi. */
export class HomePage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/");
    await expect(this.page.getByRole("button", { name: /Hızlı Oyun/ })).toBeVisible();
  }

  /** Taze bağlamda kullanıcı yoksa misafir olarak devam et. */
  async continueAsGuestIfNeeded() {
    const guest = this.page.getByRole("button", { name: /Misafir Devam Et/ });
    if (await guest.isVisible().catch(() => false)) {
      await guest.click();
      // Misafir hesabı oluşup UI güncellenene kadar bekle (oturum yarışı önleme).
      await expect(guest).toBeHidden({ timeout: 10_000 });
      await expect(
        this.page.getByRole("button", { name: /Hızlı Oyun/ }),
      ).toBeVisible();
    }
  }

  async openQuickGame() {
    await this.page.getByRole("button", { name: /Hızlı Oyun/ }).click();
  }

  async openPuzzles() {
    await this.page.getByRole("button", { name: /Usta Pozisyonları/ }).click();
  }

  async openSettings() {
    await this.page.getByRole("button", { name: /Ayarlar/ }).first().click();
  }

  /** Sayfada dikey kaydırma olmamalı (tek sayfa duyarlığı). */
  async expectNoVerticalScroll() {
    const m = await this.page.evaluate(() => ({
      scrollH: document.documentElement.scrollHeight,
      bodyScrollH: document.body.scrollHeight,
      innerH: window.innerHeight,
    }));
    expect(m.scrollH).toBeLessThanOrEqual(m.innerH + 1);
    expect(m.bodyScrollH).toBeLessThanOrEqual(m.innerH + 1);
  }
}
