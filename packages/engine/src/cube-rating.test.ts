import { describe, expect, it } from "vitest";
import { acceptCube, canDouble, initialCube } from "./cube";
import { eloUpdate, expectedScore } from "./rating";

describe("katlama küpü", () => {
  it("ortadaki küpü herkes teklif edebilir", () => {
    const cube = initialCube();
    expect(canDouble(cube, "white")).toBe(true);
    expect(canDouble(cube, "black")).toBe(true);
  });

  it("sahibi tekrar teklif edebilir, diğer taraf edemez", () => {
    const cube = { value: 2, owner: "white" as const, crawford: false };
    expect(canDouble(cube, "white")).toBe(true);
    expect(canDouble(cube, "black")).toBe(false);
  });

  it("64'te ve Crawford'da teklif kapalı", () => {
    expect(canDouble({ value: 64, owner: null, crawford: false }, "white")).toBe(false);
    expect(canDouble({ value: 1, owner: null, crawford: true }, "white")).toBe(false);
  });

  it("kabul ikinci katlar ve sahipliği kabul edene verir", () => {
    const accepted = acceptCube(initialCube(), "black");
    expect(accepted).toEqual({ value: 2, owner: "black", crawford: false });
  });
});

describe("Elo", () => {
  it("eşit reytingde beklenen skor 0.5, galibiyet +16", () => {
    expect(expectedScore(1200, 1200)).toBeCloseTo(0.5);
    expect(eloUpdate(1200, 1200, 1)).toBe(1216);
    expect(eloUpdate(1200, 1200, 0)).toBe(1184);
  });

  it("sürpriz galibiyet daha fazla puan kazandırır", () => {
    expect(eloUpdate(1200, 1600, 1)).toBe(1229);
  });
});
