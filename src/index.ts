import { BookshelfElement } from "./BookshelfElement";

export { BookshelfElement };
export type { BookVisitEvent } from "./BookshelfElement";
export type { Book, BookSize, Shelf, Spine } from "./types";

declare global {
  interface HTMLElementTagNameMap {
    "book-shelf": BookshelfElement;
  }
  interface HTMLElementEventMap {
    "book-visit": import("./BookshelfElement").BookVisitEvent;
  }
}

if (globalThis.customElements && !customElements.get("book-shelf")) {
  customElements.define("book-shelf", BookshelfElement);
}
