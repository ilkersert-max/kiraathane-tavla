import type { CubeState, Player } from "@tavla/shared";

export const MAX_CUBE_VALUE = 64;

export function initialCube(crawford = false): CubeState {
  return { value: 1, owner: null, crawford };
}

/**
 * Küpe teklif edebilme koşulu: değer 64'ün altında, Crawford değil ve küp
 * ya ortada ya da teklif eden oyuncunun elinde.
 */
export function canDouble(cube: CubeState, player: Player): boolean {
  if (cube.crawford) return false;
  if (cube.value >= MAX_CUBE_VALUE) return false;
  return cube.owner === null || cube.owner === player;
}

export function doubledValue(cube: CubeState): number {
  return Math.min(MAX_CUBE_VALUE, cube.value * 2);
}

/** Rakip teklifi kabul etti: değer ikiye katlanır, sahiplik kabul edene geçer. */
export function acceptCube(cube: CubeState, player: Player): CubeState {
  return { value: doubledValue(cube), owner: player, crawford: cube.crawford };
}
