import { test, expect } from "../fixtures/base";
import { GamePage } from "../pages/GamePage";
import { HomePage } from "../pages/HomePage";

type SeedBoard = {
  points: number[];
  bar: { white: number; black: number };
  off: { white: number; black: number };
};

async function seedMatch(
  page: import("@playwright/test").Page,
  board: SeedBoard,
) {
  const payload = JSON.stringify({
    board,
    score: { white: 0, black: 0 },
    gameNumber: 1,
    cube: { value: 1, owner: null, crawford: false },
    activePlayer: "white",
    turnCtx: null,
    lastBotRoll: null,
    pointsToWin: 3,
    difficulty: "medium",
    phase: "human-roll",
  });
  await page.addInitScript((json: string) => {
    localStorage.setItem("tavla-match-bot-v1", json);
  }, payload);
}

async function validMarkerCenters(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    // En büyük canvas tahtadır (0x0 gizli canvas'lar var)
    let box: DOMRect | null = null;
    for (const c of document.querySelectorAll("canvas")) {
      const r = c.getBoundingClientRect();
      if (!box || r.width * r.height > box.width * box.height) box = r;
    }
    const out: { x: number; y: number }[] = [];
    for (const e of document.querySelectorAll("*")) {
      const s = getComputedStyle(e);
      if (
        parseFloat(s.borderTopWidth) >= 1.8 &&
        s.borderTopColor.includes("227")
      ) {
        const r = e.getBoundingClientRect();
        const cx = r.x + r.width / 2;
        const cy = r.y + r.height / 2;
        const inside =
          box &&
          cx >= box.x &&
          cx <= box.x + box.width &&
          cy >= box.y &&
          cy <= box.y + box.height;
        if (r.width > 10 && inside) out.push({ x: cx, y: cy });
      }
    }
    return out;
  });
}

test.describe("Sürükle-bırak ve cebe tıklama", () => {
  test("pul sürüklenerek geçerli hedefe bırakılır @smoke", async ({ page }) => {
    test.setTimeout(120_000);
    const points = Array(24).fill(0);
    points[23] = 2;
    points[12] = 5;
    points[7] = 3;
    points[5] = 5;
    points[0] = -2;
    points[11] = -5;
    points[16] = -3;
    points[18] = -5;
    await seedMatch(page, {
      points,
      bar: { white: 0, black: 0 },
      off: { white: 0, black: 0 },
    });

    const home = new HomePage(page);
    const game = new GamePage(page);
    await home.goto();
    await home.continueAsGuestIfNeeded();
    await home.openQuickGame();
    await game.expectBoardVisible();
    await game.rollDice();
    await game.expectDiceRolled();

    // Seçilebilir bir beyaz pul bul ve seç.
    let source: { x: number; y: number } | null = null;
    let markers: { x: number; y: number }[] = [];
    for (const p of [24, 13, 8, 6, 5]) {
      const c = await game.pointCenter(p);
      await page.mouse.click(c.x, c.y);
      await page.waitForTimeout(400);
      markers = await validMarkerCenters(page);
      if (markers.length > 0) {
        source = c;
        break;
      }
    }
    expect(source, "seçilebilir pul bulunmalı").not.toBeNull();
    const dest = markers.find(
      (m) => Math.hypot(m.x - source!.x, m.y - source!.y) > 30,
    );
    expect(dest, "sürükleme hedefi bulunmalı").toBeTruthy();

    // Sürükle: bas, hedefe taşı, bırak.
    await page.mouse.move(source!.x, source!.y);
    await page.mouse.down();
    await page.mouse.move(dest!.x, dest!.y, { steps: 12 });
    await page.mouse.up();

    // Hamle uygulandı: seçim halkaları kaybolmalı.
    await expect
      .poll(async () => (await validMarkerCenters(page)).length, {
        timeout: 10_000,
      })
      .toBe(0);
  });

  test("seçili pulu tekrar tıklayınca cebe gider @smoke", async ({ page }) => {
    test.setTimeout(120_000);
    const points = Array(24).fill(0);
    points[0] = 15; // beyazın hepsi 1. noktada: her zarla cebe gider
    points[23] = -5;
    points[21] = -5;
    points[19] = -5;
    await seedMatch(page, {
      points,
      bar: { white: 0, black: 0 },
      off: { white: 0, black: 0 },
    });

    const home = new HomePage(page);
    const game = new GamePage(page);
    await home.goto();
    await home.continueAsGuestIfNeeded();
    await home.openQuickGame();
    await game.expectBoardVisible();
    await game.rollDice();
    await game.expectDiceRolled();

    const c = await game.pointCenter(1);
    await page.mouse.click(c.x, c.y); // seç
    await page.waitForTimeout(400);
    await page.mouse.click(c.x, c.y); // tekrar tıkla -> cebe

    // Adım uygulandı: Geri Al etkinleşir.
    await expect
      .poll(
        async () => {
          const btn = page.getByRole("button", { name: /Geri Al/ }).first();
          if ((await btn.count()) === 0) return "yok";
          return btn.getAttribute("aria-disabled");
        },
        { timeout: 10_000 },
      )
      .not.toBe("true");
  });
});
