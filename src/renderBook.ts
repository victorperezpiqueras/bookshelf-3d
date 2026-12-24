import { bookVolume, DEPTH_SHIFT } from "./bookGeometry";
import { createElement } from "./createElement";
import type { Book } from "./types";

/** One 3D book, drawn only from its data. It knows nothing about the shelf. */
export function renderBook({ size, spine, cover }: Book): HTMLElement {
  const { height, depth, thickness } = bookVolume(size);

  const title = createElement(
    "span",
    {
      className: "book__spine-title",
      style: {
        top: `${spine.start}%`,
        "font-size": `calc(var(--book-h) * ${spine.fontSize / 100})`,
        "font-family": spine.font,
        "font-weight": spine.fontWeight ?? "",
        color: spine.color,
        "text-shadow": spine.shadow ? `0.07em 0.07em ${spine.shadow}` : "",
      },
    },
    spine.text,
  );

  return createElement(
    "span",
    {
      className: "book",
      style: {
        "--book-h": `${height}px`,
        "--spine-w": `${thickness}px`,
        "--book-depth": `${depth}px`,
        "--depth-x": `${DEPTH_SHIFT.x}`,
        "--depth-y": `${DEPTH_SHIFT.y}`,
      },
    },
    createElement(
      "span",
      {
        className: "book__face book__spine",
        style: { background: spine.background },
      },
      title,
    ),
    createElement("span", {
      className: "book__face book__cover",
      style: { "background-image": `url(${JSON.stringify(cover)})` },
    }),
    createElement("span", { className: "book__face book__top" }),
    createElement("span", { className: "book__face book__bot" }),
  );
}
