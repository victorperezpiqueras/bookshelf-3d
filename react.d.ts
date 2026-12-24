import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { BookshelfElement, BookVisitEvent, Shelf } from "bookshelf-3d";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "book-shelf": DetailedHTMLProps<
        HTMLAttributes<BookshelfElement>,
        BookshelfElement
      > & {
        shelves: Shelf[];
        lean?: number;
        "open-lean"?: number;
        "open-turn"?: number;
        "turn-ms"?: number;
        "onbook-visit"?: (event: BookVisitEvent) => void;
      };
    }
  }
}
