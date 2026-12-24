import type { Book, Shelf } from "../src/index";

/** A made-up book, with a plain cover in the colours of its spine. */
const book = (
  title: string,
  [heightMm, widthMm, thicknessMm]: [number, number, number],
  background: string,
  color: string,
): Book => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${widthMm} ${heightMm}"><rect width="100%" height="100%" fill="${background}"/><text x="50%" y="40%" fill="${color}" font-family="sans-serif" font-size="12" text-anchor="middle">${title}</text></svg>`;
  return {
    title,
    link: `https://example.com/${title.toLowerCase().replaceAll(" ", "-")}`,
    cover: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    size: { heightMm, widthMm, thicknessMm },
    spine: {
      text: title,
      background,
      color,
      font: "sans-serif",
      // Small enough for the thinnest spines.
      fontSize: Math.min(5, (80 * thicknessMm) / heightMm),
      start: 10,
    },
  };
};

export const shelves: Shelf[] = [
  {
    label: "Cooking",
    glow: "#fbbf24",
    books: [
      book("Soup for One", [198, 129, 14], "#7f1d1d", "#fef2f2"),
      book("The Patient Baker", [254, 203, 34], "#fef3c7", "#78350f"),
      book("Salt and Time", [235, 178, 26], "#0f766e", "#f0fdfa"),
      book("Forty Kinds of Rice", [216, 140, 20], "#f8fafc", "#334155"),
      book("A Knife of My Own", [229, 152, 12], "#1e293b", "#fbbf24"),
      book("Slow Sundays", [246, 189, 40], "#9a3412", "#ffedd5"),
    ],
  },
  {
    label: "Astronomy",
    glow: "#60a5fa",
    books: [
      book("Small Moons", [203, 133, 18], "#312e81", "#e0e7ff"),
      book("The Night Atlas", [280, 215, 30], "#0c0a09", "#fde68a"),
      book("Dust and Gravity", [234, 156, 45], "#e2e8f0", "#be185d"),
      book("Listening to Pulsars", [229, 152, 24], "#164e63", "#ecfeff"),
      book("Backyard Comets", [210, 148, 11], "#ca8a04", "#1c1917"),
      book("Before First Light", [240, 160, 33], "#4c1d95", "#f5f3ff"),
      book("How Stars End", [198, 129, 22], "#fafaf9", "#b91c1c"),
      book("Red Giants", [235, 165, 28], "#b91c1c", "#fff7ed"),
      book("The Long Orbit", [222, 146, 36], "#14532d", "#dcfce7"),
      book("Maps of Mars", [250, 190, 16], "#fdba74", "#431407"),
    ],
  },
];
