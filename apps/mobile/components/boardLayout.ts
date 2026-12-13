import type { Player } from "@tavla/shared";

export interface BoardLayout {
  width: number;
  height: number;
  pad: number;
  barWidth: number;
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
  const pad = 16;
  const barWidth = Math.max(28, width * 0.075);
  // Kenar hazneleri: sol=siyah, sağ=beyaz (dikey sütunlar)
  const trayW = Math.min(64, Math.max(40, Math.round(width * 0.085)));
  const trayGap = 10;
  const innerX0 = pad + trayW + trayGap;
  const innerW = width - pad * 2 - trayW * 2 - trayGap * 2;
  const innerH = height - pad * 2;
  const colW = (innerW - barWidth) / 12;
  const midH = innerH * 0.13;
  const rowH = (innerH - midH) / 2;
  const topRowY = pad;
  const midY = pad + rowH;
  const bottomRowY = midY + midH;
  const checkerR = Math.max(9, Math.min(colW / 2 - 2, rowH / 10 - 1.5));
  const trayDiscR = Math.min(checkerR, trayW / 2 - 5);
  const offW = trayW;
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
      y: isTop ? pad + 2 : pad + innerH - 2,
      direction: (isTop ? 1 : -1) as 1 | -1,
    };
  });
  const leftTray = { x: pad, y: pad, width: offW, height: innerH };
  const rightTray = {
    x: innerX0 + innerW + trayGap,
    y: pad,
    width: offW,
    height: innerH,
  };
  return {
    width,
    height,
    pad,
    barWidth,
    innerX0,
    innerY0: pad,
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
    offTrayWhite: flipped ? leftTray : rightTray,
    offTrayBlack: flipped ? rightTray : leftTray,
    // Geriye uyumluluk: varsayılan hazne beyazınki
    offTray: flipped ? leftTray : rightTray,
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

  const inTray = (t: { x: number; y: number; width: number; height: number }) =>
    x >= t.x && x <= t.x + t.width && y >= t.y && y <= t.y + t.height;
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
