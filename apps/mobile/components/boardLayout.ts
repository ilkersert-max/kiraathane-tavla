import type { Player } from "@tavla/shared";

export interface BoardLayout {
  width: number;
  height: number;
  pad: number;
  barWidth: number;
  /** Üst/alt toplama şeritlerinin yüksekliği. */
  trayH: number;
  trayGap: number;
  innerX0: number;
  innerY0: number;
  innerW: number;
  innerH: number;
  colW: number;
  topRowY: number;
  topRowH: number;
  midY: number;
  midH: number;
  bottomRowY: number;
  bottomRowH: number;
  checkerR: number;
  /** Hazne pullarının yarıçapı (pul boyutuna oranlı). */
  trayDiscR: number;
  /** Siyah bakışı: noktalar 25−p ile görsel yuvalara eşlenir, hazneler yer değiştirir. */
  flipped: boolean;
  /** 24 hanenin görsel yuva merkezleri ve büyüme yönü (indeks: gerçek nokta−1). */
  pointCenters: { x: number; y: number; direction: 1 | -1 }[];
  offTray: { x: number; y: number; width: number; height: number };
  offTrayWhite: { x: number; y: number; width: number; height: number };
  offTrayBlack: { x: number; y: number; width: number; height: number };
}

export function computeLayout(
  width: number,
  height: number,
  flipped = false,
): BoardLayout {
  const pad = 12;
  const barWidth = Math.max(26, width * 0.07);
  // Toplama cepleri yanlarda değil, üst/alt yatay şeritlerde:
  // oyun alanı tam genişliği kullanır, sütunlar/pullar büyür.
  const trayH = Math.round(Math.min(38, Math.max(26, height * 0.07)));
  const trayGap = 6;
  const innerX0 = pad;
  const innerY0 = pad + trayH + trayGap;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2 - trayH * 2 - trayGap * 2;
  const colW = (innerW - barWidth) / 12;
  const midH = innerH * 0.12;
  const rowH = (innerH - midH) / 2;
  const topRowY = innerY0;
  const midY = innerY0 + rowH;
  const bottomRowY = midY + midH;
  const checkerR = Math.max(9, Math.min(colW / 2 - 2, rowH / 10 - 1.5));
  const trayDiscR = Math.min(checkerR, trayH / 2 - 3);
  const pointCenters = Array.from({ length: 24 }, (_, i) => {
    const point = i + 1;
    const vp = flipped ? 25 - point : point;
    const col = vp <= 12 ? 12 - vp : vp - 13;
    const cx =
      col < 6
        ? innerX0 + col * colW + colW / 2
        : innerX0 + 6 * colW + barWidth + (col - 6) * colW + colW / 2;
    const isTop = vp > 12;
    return {
      x: cx,
      y: isTop ? innerY0 + 2 : innerY0 + innerH - 2,
      direction: (isTop ? 1 : -1) as 1 | -1,
    };
  });
  const topTray = { x: pad, y: pad, width: innerW, height: trayH };
  const bottomTray = {
    x: pad,
    y: pad + trayH + trayGap + innerH + trayGap,
    width: innerW,
    height: trayH,
  };
  return {
    width,
    height,
    pad,
    barWidth,
    trayH,
    trayGap,
    innerX0,
    innerY0,
    innerW,
    innerH,
    colW,
    topRowY,
    topRowH: rowH,
    midY,
    midH,
    bottomRowY,
    bottomRowH: rowH,
    checkerR,
    trayDiscR,
    flipped,
    pointCenters,
    offTrayWhite: flipped ? topTray : bottomTray,
    offTrayBlack: flipped ? bottomTray : topTray,
    // Geriye uyumluluk: varsayılan hazne beyazınki
    offTray: flipped ? topTray : bottomTray,
  };
}

/**
 * Cep şeridindeki `index`-inci pulun merkezi.
 * Üst şerit soldan sağa, alt şerit sağdan sola dizilir (180° çevirme simetrisi).
 * Adım, taşma olmaması için 15 pul kapasitesine göre sabitlenir;
 * böylece pul sayısı artsa bile öncekiler yer değiştirmez.
 */
export function trayDiscPosition(
  layout: BoardLayout,
  player: Player,
  index: number,
): { x: number; y: number } {
  const tray =
    player === "white" ? layout.offTrayWhite : layout.offTrayBlack;
  const r = layout.trayDiscR;
  const isTopTray = tray.y < layout.height / 2;
  const diameter = r * 2;
  const maxSpan = Math.max(0, tray.width - 12 - diameter);
  const step = Math.min(diameter * 0.85, 14 > 0 ? maxSpan / 14 : 0);
  const direction = isTopTray ? 1 : -1;
  const startX = isTopTray
    ? tray.x + 6 + r
    : tray.x + tray.width - 6 - r;
  return {
    x: startX + direction * index * step,
    y: tray.y + tray.height / 2,
  };
}

/** Gerçek puan -> ekranda göründüğü puan (siyah bakışında 25−p). */
export function visualPoint(point: number, flipped: boolean): number {
  return flipped ? 25 - point : point;
}

/** Puan -> sütun (0..11). Alt sıra beyaz bakışıyla 12..1, üst sıra 13..24. */
export function pointColumn(point: number): number {
  return point <= 12 ? 12 - point : point - 13;
}

export function columnX(layout: BoardLayout, col: number): number {
  const barX0 = layout.innerX0 + layout.colW * 6;
  return col < 6
    ? layout.innerX0 + col * layout.colW
    : barX0 + layout.barWidth + (col - 6) * layout.colW;
}

export function columnCenterX(layout: BoardLayout, col: number): number {
  return columnX(layout, col) + layout.colW / 2;
}

export function barX(layout: BoardLayout): number {
  return layout.innerX0 + layout.colW * 6;
}

export type TapTarget =
  | { kind: "point"; point: number }
  | { kind: "bar" }
  | { kind: "off" }
  | { kind: "none" };

export function hitTest(layout: BoardLayout, x: number, y: number): TapTarget {
  const bx = barX(layout);
  const inRows =
    (y >= layout.topRowY && y < layout.midY) ||
    (y >= layout.bottomRowY && y <= layout.bottomRowY + layout.bottomRowH);

  if (x >= bx && x <= bx + layout.barWidth && inRows) return { kind: "bar" };

  // Cep şeritleri ince; dokunma alanı dikeyde birkaç px genişletilir
  const inTray = (t: { x: number; y: number; width: number; height: number }) =>
    x >= t.x &&
    x <= t.x + t.width &&
    y >= t.y - 5 &&
    y <= t.y + t.height + 5;
  if (inTray(layout.offTrayWhite) || inTray(layout.offTrayBlack)) {
    return { kind: "off" };
  }

  const isTop = y < layout.midY;
  const isBottom = y >= layout.bottomRowY;
  if (!isTop && !isBottom) return { kind: "none" };
  if (x < layout.innerX0 || x > layout.innerX0 + layout.innerW) return { kind: "none" };

  let col: number;
  if (x < bx) col = Math.floor((x - layout.innerX0) / layout.colW);
  else if (x > bx + layout.barWidth) {
    col = 6 + Math.floor((x - bx - layout.barWidth) / layout.colW);
  } else return { kind: "bar" };
  col = Math.max(0, Math.min(11, col));

  const vp = isTop ? 13 + col : 12 - col;
  return { kind: "point", point: visualPoint(vp, layout.flipped) };
}

function stackStep(layout: BoardLayout, rowH: number, count: number): number {
  if (count <= 1) return 0;
  // Hafif bindirmeli adım: çapın %92'si
  const natural = layout.checkerR * 2 * 0.92;
  if (count <= 5) return natural;
  return (rowH - layout.checkerR * 2 - 6) / 4;
}

/** Bir puandaki (kenardan `index`.) taşın merkezi. */
export function checkerPosition(
  layout: BoardLayout,
  point: number,
  index: number,
  count: number,
): { x: number; y: number } {
  const vp = visualPoint(point, layout.flipped);
  const cx =
    layout.pointCenters[point - 1]?.x ??
    columnCenterX(layout, pointColumn(vp));
  const step = stackStep(layout, layout.topRowH, count);
  if (vp > 12) {
    return { x: cx, y: layout.topRowY + layout.checkerR + 2 + index * step };
  }
  return {
    x: cx,
    y: layout.bottomRowY + layout.bottomRowH - layout.checkerR - 2 - index * step,
  };
}

/** Bar'daki taşın merkezi; beyaz altta, siyah üstte birikir (bakış çevrilirse tersi). */
export function barCheckerPosition(
  layout: BoardLayout,
  player: Player,
  index: number,
  count: number,
): { x: number; y: number } {
  const cx = barX(layout) + layout.barWidth / 2;
  const isTop = layout.flipped ? player === "white" : player === "black";
  const rowH = isTop ? layout.topRowH : layout.bottomRowH;
  const step = stackStep(layout, rowH, count);
  if (isTop) {
    return { x: cx, y: layout.topRowY + layout.checkerR + 2 + index * step };
  }
  return {
    x: cx,
    y: layout.bottomRowY + layout.bottomRowH - layout.checkerR - 2 - index * step,
  };
}
