import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "../fixtures/base";
import { HomePage } from "../pages/HomePage";

test.describe("Erişilebilirlik", () => {
  test("ana ekranda kritik/ciddi axe ihlali yok @a11y", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();

    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});
