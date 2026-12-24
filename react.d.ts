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
        "onbook-visit"?: (event: BookVisitEvent) => void;
      };
    }
  }
}
