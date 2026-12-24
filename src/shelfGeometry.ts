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

/** How the books stand on the shelf, in degrees. */
export type BookPose = {
  /** How far the closed books lean to the left. */
  lean: number;
  /** How far the open book leans to the left. */
  openLean: number;
  /** How far the open book turns to show its cover; at 90 it faces the reader. */
  openTurn: number;
};

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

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
    /** Moves the open book sideways from the left of its spine, in px. */
    openShift: number;
    /** Projected width of the closed cover, in px. */
    side: number;
  }[];
};

/** Projected layout of one shelf with at least one book, at scale 1. */
export function measureScene(books: Book[], pose: BookPose): ShelfScene {
  const volumes = books.map((book) => bookVolume(book.size));
  const lean = toRadians(pose.lean);
  const openLean = toRadians(pose.openLean);
  const openTurn = toRadians(pose.openTurn);

  // A leaning spine takes up more of the shelf than its thickness.
  const areaWidths = volumes.map(
    ({ thickness }) => thickness / Math.cos(lean) + BOOK_GAP,
  );
  const contentWidth = areaWidths.reduce((sum, width) => sum + width, 0);
  const rowHeight = Math.max(
    ...volumes.map(
      ({ height, thickness }) =>
        height * Math.cos(lean) + thickness * Math.sin(lean),
    ),
  );
  const maxDepth = Math.max(...volumes.map(({ depth }) => depth));

  const topProjection = maxDepth * DEPTH_SHIFT.y;
  const plankDrop = PLANK_LIP * DEPTH_SHIFT.y;
  const plankDepth = maxDepth + PLANK_LIP;

  // Where the scene starts and ends, measured from the left of the row. It has
  // to be at least as wide as an open book.
  const plankLeft = -(PLANK_OVERHANG + PLANK_LIP * DEPTH_SHIFT.x);
  // The top of the first book can lean out past the board.
  const left = Math.min(
    plankLeft,
    BOOK_GAP / 2 - volumes[0].height * Math.sin(lean),
  );
  const openBooks = volumes.map(({ height, depth, thickness }) => ({
    // The cover, and the part of the spine that still shows beside it.
    width: depth * Math.sin(openTurn) + thickness * Math.cos(openTurn),
    // The top of a leaning book reaches further left than its foot. The padding
    // of the scene absorbs a small lean.
    minLeft: left + Math.max(0, height * Math.sin(openLean) - SCENE_PADDING),
  }));
  const right = Math.max(
    contentWidth + PLANK_OVERHANG + maxDepth * DEPTH_SHIFT.x,
    ...openBooks.map(({ width, minLeft }) => minLeft + width),
  );

  let areaLeft = 0;
  const placedBooks = volumes.map(({ depth }, index) => {
    const areaWidth = areaWidths[index];
    const open = openBooks[index];
    const bookLeft = areaLeft + BOOK_GAP / 2;
    const center = areaLeft + areaWidth / 2;
    areaLeft += areaWidth;
    // Centred on the closed book, unless that would leave the scene.
    const openLeft = Math.min(
      Math.max(center - open.width / 2, open.minLeft),
      right - open.width,
    );
    return {
      areaWidth,
      openShift: openLeft - bookLeft,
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
      "--book-lean": `${-pose.lean}deg`,
      "--open-lean": `${-pose.openLean}deg`,
      "--open-turn": `${-pose.openTurn}deg`,
      "--lean-shift": px((rowHeight / 2) * Math.tan(lean)),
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
