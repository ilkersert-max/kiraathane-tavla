import { test as base, expect } from "@playwright/test";

/**
 * Konsol hatası politikası: sayfa hatası veya console.error içeren test düşer.
 * (React DevTools bilgisi ve Reanimated uyarıları error seviyesinde olmadığı
 * için teste takılmaz.)
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      errors.push(String(err));
    });
    await use(errors);
    const blocking = errors.filter((e) => !e.includes("favicon"));
    expect(blocking, "konsol hataları").toEqual([]);
  },
});

export { expect };
