import { describe, expect, it } from "vitest";
import {
  canBearOff,
  createInitialBoard,
  pipCount,
  validateBoard,
} from "./board";
import {
  applyStep,
  getLegalTurns,
  getSingleMoves,
  turnKey,
  validateTurn,
} from "./moves";
import { makeBoard } from "./testUtils";

describe("başlangıç dizilimi", () => {
  it("geçerli tahta üretir ve pip sayısı 167'dir", () => {
    const board = createInitialBoard();
    expect(validateBoard(board)).toEqual([]);
    expect(pipCount(board, "white")).toBe(167);
    expect(pipCount(board, "black")).toBe(167);
    expect(board.points[23]).toBe(2); // 24'te 2 beyaz
    expect(board.points[0]).toBe(-2); // 1'de 2 siyah
  });

  it("açılışta tek zar hamleleri doğru üretilir", () => {
    const board = createInitialBoard();
    expect(getSingleMoves(board, "white", 3)).toHaveLength(4);
    const die5 = getSingleMoves(board, "white", 5);
    // 24->19 (5 siyah) ve 6->1 (2 siyah) blokludur; yalnızca iki taş oynar.
    expect(die5.map((m) => m.to).sort((a, b) => a - b)).toEqual([3, 8]);
  });
});

describe("tek zar kuralları", () => {
  it("blot kırılır ve taş bar'a gider", () => {
    const board = makeBoard({ 8: 3, 5: -1 });
    const moves = getSingleMoves(board, "white", 3);
    const hit = moves.find((m) => m.from === 8 && m.to === 5);
    expect(hit?.hit).toBe(true);
    const next = applyStep(board, hit!);
    expect(next.points[4]).toBe(1); // 5. puan beyazın
    expect(next.bar.black).toBe(1);
    expect(next.points[7]).toBe(2);
    expect(board.bar.black).toBe(0); // girdi değişmedi
  });

  it("2+ taşa inilemez", () => {
    const board = makeBoard({ 8: 3, 5: -2 });
    const moves = getSingleMoves(board, "white", 3);
    expect(moves.some((m) => m.to === 5)).toBe(false);
  });

  it("bar'da taş varken giriş zorunludur", () => {
    const board = makeBoard({ 8: 3 }, { barWhite: 1 });
    const moves = getSingleMoves(board, "white", 3);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ from: -1, to: 22 });
  });

  it("tüm girişler kapalıysa boş tur tek yasal turdur", () => {
    const board = makeBoard(
      { 19: -2, 20: -2, 21: -2, 22: -2, 23: -2, 24: -2 },
      { barWhite: 1 },
    );
    expect(getLegalTurns(board, "white", [3, 4])).toEqual([[]]);
    const ok = validateTurn(board, "white", [3, 4], []);
    expect(ok.ok).toBe(true);
    const bad = validateTurn(board, "white", [3, 4], [
      { player: "white", die: 3, from: -1, to: 22, hit: false },
    ]);
    expect(bad.ok).toBe(false);
  });
});

describe("taşıma (bear-off)", () => {
  it("tam zarla en uzaktaki taştan taşıma yapılır, fazlası başkadan yapılamaz", () => {
    const board = makeBoard({ 6: 2, 4: 1, 2: 1 }, { offWhite: 11 });
    expect(canBearOff(board, "white")).toBe(true);
    const moves = getSingleMoves(board, "white", 4);
    expect(moves.some((m) => m.from === 4 && m.to === 0)).toBe(true);
    expect(moves.some((m) => m.from === 2 && m.to === 0)).toBe(false);
  });

  it("yüksek zar en uzaktaki taştan taşırır", () => {
    const board = makeBoard({ 5: 1, 3: 1 }, { offWhite: 13 });
    const moves = getSingleMoves(board, "white", 6);
    expect(moves.some((m) => m.from === 5 && m.to === 0)).toBe(true);
    expect(moves.some((m) => m.from === 3 && m.to === 0)).toBe(false);
  });

  it("tüm taşlar home'da değilse taşıma yok", () => {
    const board = makeBoard({ 7: 1, 1: 1 }, { offWhite: 13 });
    expect(canBearOff(board, "white")).toBe(false);
    const moves = getSingleMoves(board, "white", 6);
    expect(moves.some((m) => m.to === 0)).toBe(false);
  });
});

describe("maksimal tur kuralları", () => {
  it("iki zar da kullanılır (açılış 3-1)", () => {
    const board = createInitialBoard();
    const turns = getLegalTurns(board, "white", [3, 1]);
    expect(turns.length).toBeGreaterThan(0);
    expect(turns.every((t) => t.length === 2)).toBe(true);
  });

  it("çiftte dört zar kullanılır", () => {
    const board = createInitialBoard();
    const turns = getLegalTurns(board, "white", [2, 2]);
    expect(turns.length).toBeGreaterThan(0);
    expect(turns.every((t) => t.length === 4)).toBe(true);
  });

  it("eksik zar kullanımını reddeder, tam turu kabul eder", () => {
    const board = createInitialBoard();
    const turns = getLegalTurns(board, "white", [3, 1]);
    const full = turns[0]!;
    const underused = validateTurn(board, "white", [3, 1], full.slice(0, 1));
    expect(underused).toEqual({ ok: false, error: "underused-dice" });

    const ok = validateTurn(board, "white", [3, 1], full);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(turnKey(full)).toBeTruthy();
      expect(ok.board).not.toBe(board);
    }
  });

  it("hit bayrağı uyuşmazlığını reddeder", () => {
    const board = makeBoard({ 8: 3, 5: -1 });
    const turns = getLegalTurns(board, "white", [3, 1]);
    const hitTurn = turns.find((t) => t.some((s) => s.hit));
    expect(hitTurn).toBeDefined();
    const forged = hitTurn!.map((s) => (s.hit ? { ...s, hit: false } : s));
    const result = validateTurn(board, "white", [3, 1], forged);
    expect(result).toEqual({ ok: false, error: "hit-flag-mismatch" });
  });

  it("donmuş (freeze) girdi üzerinde motor çalışır (immutability)", () => {
    const board = createInitialBoard();
    Object.freeze(board);
    Object.freeze(board.points);
    Object.freeze(board.bar);
    Object.freeze(board.off);
    const turns = getLegalTurns(board, "white", [6, 5]);
    expect(turns.length).toBeGreaterThan(0);
    expect(() => applyStep(board, turns[0]![0]!)).not.toThrow();
  });
});
