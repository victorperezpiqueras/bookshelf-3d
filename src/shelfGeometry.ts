import type { Book } from "./types";
import { bookVolume, DEPTH_SHIFT } from "./bookGeometry";

/**
 * Geometry of the 3D shelf.
 *
 * Every book's size comes from its real dimensions, so the *only* safe way to
 * fit a shelf on a narrow screen is to scale the whole scene uniformly — scaling
 * axes independently would distort proportions that are meant to match the
 * physical books.
 *
 * The board is drawn with the same projection as the books (`DEPTH_SHIFT`):
 * anything that runs along the shelf is horizontal on screen, and only depth
 * moves a point right and up. The books lean, but the board stays level.
 */

/** How far the books lean to the left, in degrees. */
const BOOK_LEAN = 15;

const LEAN_RADIANS = (BOOK_LEAN * Math.PI) / 180;

/** Thickness of the shelf board, in px — its front edge holds the title. */
const PLANK_THICKNESS = 34;

/** Horizontal gap between two leaning spines, in px. */
const BOOK_GAP = 5;

/** How far the board sticks out past the first and last book, in px. */
const PLANK_OVERHANG = 28;

/** How far the board sticks out in front of the spines, in px of depth. */
const PLANK_LIP = 40;

/** Slack around the projected scene for the light and open covers. */
const SCENE_PADDING = 18;

export type ShelfScene = {
  /** Projected width of the whole scene, in px (unscaled). */
  width: number;
  /** Projected height of the whole scene, in px (unscaled). */
  height: number;
  /** Lengths and angles that `bookshelf.css` draws the shelf with. */
  cssVars: Record<`--${string}`, string>;
  /** One per book, in the same order. */
  books: {
    /** Width of the part of the shelf that opens the book, in px. */
    areaWidth: number;
    /** Moves the open cover sideways from the left of its spine, in px. */
    openShift: number;
    /** Projected width of the closed cover, in px. */
    side: number;
  }[];
};

/** Projected layout of one shelf with at least one book, at scale 1. */
export function measureScene(books: Book[]): ShelfScene {
  const volumes = books.map((book) => bookVolume(book.size));

  // A leaning spine takes up more of the shelf than its thickness.
  const areaWidths = volumes.map(
    ({ thickness }) => thickness / Math.cos(LEAN_RADIANS) + BOOK_GAP,
  );
  const contentWidth = areaWidths.reduce((sum, width) => sum + width, 0);
  const rowHeight = Math.max(
    ...volumes.map(
      ({ height, thickness }) =>
        height * Math.cos(LEAN_RADIANS) + thickness * Math.sin(LEAN_RADIANS),
    ),
  );
  const maxDepth = Math.max(...volumes.map(({ depth }) => depth));

  const topProjection = maxDepth * DEPTH_SHIFT.y;
  const plankDrop = PLANK_LIP * DEPTH_SHIFT.y;
  const plankDepth = maxDepth + PLANK_LIP;

  // Where the scene starts and ends, measured from the left of the row. It has
  // to be at least as wide as an open cover.
  const plankLeft = -(PLANK_OVERHANG + PLANK_LIP * DEPTH_SHIFT.x);
  // The top of the first book can lean out past the board.
  const left = Math.min(
    plankLeft,
    BOOK_GAP / 2 - volumes[0].height * Math.sin(LEAN_RADIANS),
  );
  const right = Math.max(
    contentWidth + PLANK_OVERHANG + maxDepth * DEPTH_SHIFT.x,
    left + maxDepth,
  );

  let areaLeft = 0;
  const placedBooks = volumes.map(({ depth }, index) => {
    const areaWidth = areaWidths[index];
    const bookLeft = areaLeft + BOOK_GAP / 2;
    const center = areaLeft + areaWidth / 2;
    areaLeft += areaWidth;
    // Centred on the closed book, unless that would leave the scene.
    const coverLeft = Math.min(
      Math.max(center - depth / 2, left),
      right - depth,
    );
    return {
      areaWidth,
      openShift: coverLeft - bookLeft,
      side: depth * DEPTH_SHIFT.x,
    };
  });

  const px = (value: number) => `${value}px`;
  const width = right - left + SCENE_PADDING * 2;
  const height =
    topProjection + rowHeight + plankDrop + PLANK_THICKNESS + SCENE_PADDING * 2;

  return {
    width,
    height,
    cssVars: {
      "--scene-w": px(width),
      "--scene-h": px(height),
      "--row-left": px(SCENE_PADDING - left),
      "--content-w": px(contentWidth),
      "--row-h": px(rowHeight),
      "--top-projection": px(topProjection),
      "--baseline": px(plankDrop + PLANK_THICKNESS + SCENE_PADDING),
      "--book-gap": px(BOOK_GAP),
      "--book-lean": `${-BOOK_LEAN}deg`,
      "--lean-shift": px((rowHeight / 2) * Math.tan(LEAN_RADIANS)),
      "--plank-left": px(plankLeft),
      "--plank-w": px(contentWidth + PLANK_OVERHANG * 2),
      "--plank-drop": px(plankDrop),
      "--plank-thickness": px(PLANK_THICKNESS),
      "--plank-rise": px(plankDepth * DEPTH_SHIFT.y),
      "--plank-run": px(plankDepth * DEPTH_SHIFT.x),
      "--plank-side-skew": `${-Math.atan(DEPTH_SHIFT.y / DEPTH_SHIFT.x)}rad`,
      "--plank-top-skew": `${-Math.atan(DEPTH_SHIFT.x / DEPTH_SHIFT.y)}rad`,
    },
    books: placedBooks,
  };
}
