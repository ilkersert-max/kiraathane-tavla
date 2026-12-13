import { test, expect } from "../fixtures/base";
import { GamePage } from "../pages/GamePage";
import { HomePage } from "../pages/HomePage";

test.describe("Hızlı oyun", () => {
  test("tahta açılır, zar atılır, pul seçilir @smoke @critical", async ({ page }) => {
    test.setTimeout(120_000);
    // Deterministik başlangıç: açılış animasyonlarının rastgeleliğini/test
    // süresini bypas etmek için insan sırası hazır kaydedilmiş maç tohumlanır.
    await page.addInitScript(() => {
      const points = Array(24).fill(0);
      points[23] = 2;
      points[12] = 5;
      points[7] = 3;
      points[5] = 5;
      points[0] = -2;
      points[11] = -5;
      points[16] = -3;
      points[18] = -5;
      const board = {
        points,
        bar: { white: 0, black: 0 },
        off: { white: 0, black: 0 },
      };
      localStorage.setItem(
        "tavla-match-bot-v1",
        JSON.stringify({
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
        }),
      );
    });
    const home = new HomePage(page);
    const game = new GamePage(page);

    await home.goto();
    await home.continueAsGuestIfNeeded();
    await home.openQuickGame();

    await game.expectBoardVisible();
    await game.rollDice();
    await game.expectDiceRolled();

    const selected = await game.trySelectChecker();
    expect(selected, "en az bir pul seçilebilmeli").toBeTruthy();
  });
});
