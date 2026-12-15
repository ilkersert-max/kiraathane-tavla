import { expect, type Page } from "@playwright/test";

/** Oyun ekranı (apps/mobile/app/game.tsx) sayfa nesnesi. */
export class GamePage {
  constructor(private readonly page: Page) {}

  canvas() {
    return this.page.locator("canvas:visible").first();
  }

  async expectBoardVisible() {
    await expect(this.canvas()).toBeVisible();
  }

  /**
   * Açılışı insan kazanırsa zar otomatik atılır ("Taş seç" durumu);
   * bot kazanırsa onun açılışı beklenip Zar At düğmesine basılır.
   */
  async rollDice() {
    const zarAt = this.page.getByRole("button", { name: /Zar At/ });
    const tasSec = this.page.getByText(/Taş seç/);
    await expect(zarAt.or(tasSec).first()).toBeVisible({ timeout: 45_000 });
    if (await tasSec.isVisible().catch(() => false)) return;
    await zarAt.click();
  }

  async expectDiceRolled() {
    const rolled = this.page
      .getByText(/Zarların [1-6]-[1-6]/)
      .or(this.page.getByText(/Taş seç/));
    await expect(rolled.first()).toBeVisible({ timeout: 15_000 });
  }

  /**
   * Bir puandaki en üst beyaz pulun merkezini mutlak sayfa koordinatlarıyla
   * döndürür (boardLayout oranlarıyla). Sürükleme testleri için.
   */
  async pointCenter(point: number): Promise<{ x: number; y: number }> {
    const box = await this.canvas().boundingBox();
    if (!box) throw new Error("Tahta canvas bounding box alınamadı");
    const W = box.width;
    const H = box.height;
    const pad = 12;
    const trayH = Math.round(Math.min(38, Math.max(26, H * 0.07)));
    const trayGap = 6;
    const innerX0 = pad;
    const innerY0 = pad + trayH + trayGap;
    const innerW = W - pad * 2;
    const innerH = H - pad * 2 - trayH * 2 - trayGap * 2;
    const barW = Math.max(26, W * 0.07);
    const colW = (innerW - barW) / 12;
    const col = point <= 12 ? 12 - point : point - 13;
    const cx =
      col < 6
        ? innerX0 + col * colW + colW / 2
        : innerX0 + 6 * colW + barW + (col - 6) * colW + colW / 2;
    const rowH = (innerH - innerH * 0.12) / 2;
    const checkerR = Math.max(9, Math.min(colW / 2 - 2, rowH / 10 - 1.5));
    const y = point > 12 ? innerY0 + checkerR + 2 : innerY0 + innerH - checkerR - 2;
    return { x: box.x + cx, y: box.y + y };
  }

  /** Alt cep şeridinin merkezi (bearing-off bırakma noktası). */
  async trayCenter(): Promise<{ x: number; y: number }> {
    const box = await this.canvas().boundingBox();
    if (!box) throw new Error("Tahta canvas bounding box alınamadı");
    const H = box.height;
    const pad = 12;
    const trayH = Math.round(Math.min(38, Math.max(26, H * 0.07)));
    return { x: box.x + box.width / 2, y: box.y + (H - pad - trayH / 2) };
  }

  /**
   * Beyaz pulların başlangıç noktalarına (gerçek pointer ile) tıklayarak
   * seçilebilir bir pul arar. Zar rastgele olduğu için aday noktaların
   * hepsi denenir; en az bir seçimde geçerli hamle halkası (DOM'da
   * absolute konumlanan halka) ya da Geri Al etkinleşmesi beklenir.
   */
  async trySelectChecker() {
    const box = await this.canvas().boundingBox();
    if (!box) throw new Error("Tahta canvas bounding box alınamadı");
    // boardLayout oranlarından beyaz başlangıç noktalarının merkezleri
    // (sabit kesirler dar mobil tahtada sütunları ıskalıyor).
    const W = box.width;
    const H = box.height;
    // boardLayout.ts computeLayout ile aynı oranlar (cep şeritleri üst/altta)
    const pad = 12;
    const trayH = Math.round(Math.min(38, Math.max(26, H * 0.07)));
    const trayGap = 6;
    const innerX0 = pad;
    const innerY0 = pad + trayH + trayGap;
    const innerW = W - pad * 2;
    const innerH = H - pad * 2 - trayH * 2 - trayGap * 2;
    const barW = Math.max(26, W * 0.07);
    const colW = (innerW - barW) / 12;
    const colX = (col: number) =>
      col < 6
        ? innerX0 + col * colW + colW / 2
        : innerX0 + 6 * colW + barW + (col - 6) * colW + colW / 2;
    const pointColumn = (p: number) => (p <= 12 ? 12 - p : p - 13);
    const rowH = (innerH - innerH * 0.12) / 2;
    const checkerR = Math.max(9, Math.min(colW / 2 - 2, rowH / 10 - 1.5));
    const topY = innerY0 + checkerR + 2;
    const bottomY = innerY0 + innerH - checkerR - 2;
    const candidates: [number, number][] = [24, 13, 8, 6, 5].map((p) => [
      colX(pointColumn(p)) / W,
      p > 12 ? topY / H : bottomY / H,
    ]);
    for (const [fx, fy] of candidates) {
      await this.page.mouse.click(box.x + fx * box.width, box.y + fy * box.height);
      // Geçerli hamle halkaları DOM'da 2.5px altın kenarlıklı öğelerdir;
      // yavaş render'da erken kaçırmamak için kısa süre yokla.
      const detected = await this.page
        .waitForFunction(
          () => {
            const markers = [...document.querySelectorAll("*")].some((e) => {
              const s = getComputedStyle(e);
              return (
                parseFloat(s.borderTopWidth) >= 2.3 &&
                s.borderTopColor === "rgb(227, 179, 65)"
              );
            });
            const undoBtn = [...document.querySelectorAll('[role="button"]')].find(
              (e) => (e.textContent || "").includes("Geri Al"),
            );
            const undoEnabled = undoBtn
              ? undoBtn.getAttribute("aria-disabled") !== "true"
              : false;
            return markers || undoEnabled;
          },
          null,
          { timeout: 2000 },
        )
        .then(() => true)
        .catch(() => false);
      if (detected) return true;
    }
    return false;
  }
}
