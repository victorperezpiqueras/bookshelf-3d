import type { BookSize } from "./types";

/** The one scale that turns real millimetres into px, shared by every book. */
const PX_PER_MM = 1.2;

/**
 * How far one px of depth moves a point on screen: right by `x` and up by `y`.
 *
 * This is an oblique projection. Unlike a turned camera, it draws everything
 * that faces the reader (spines, the edge of the board) without distortion, so
 * horizontal lines stay horizontal while the covers and page blocks still show.
 */
export const DEPTH_SHIFT = { x: 0.34, y: 0.17 } as const;

/** Size of a book's 3D volume, in px. */
export type BookVolume = {
  height: number;
  /** Front to back, which is the width of the cover. */
  depth: number;
  /** Width of the spine. */
  thickness: number;
};

export function bookVolume({
  heightMm,
  widthMm,
  thicknessMm,
}: BookSize): BookVolume {
  return {
    height: heightMm * PX_PER_MM,
    depth: widthMm * PX_PER_MM,
    thickness: thicknessMm * PX_PER_MM,
  };
}
