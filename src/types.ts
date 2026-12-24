/** The physical book, as its publisher or booksellers list it. */
export type BookSize = {
  heightMm: number;
  /** Width of the cover. */
  widthMm: number;
  /** Width of the spine. */
  thicknessMm: number;
};

export type Spine = {
  text: string;
  /** CSS background of the spine face. */
  background: string;
  /** CSS colour of the text. */
  color: string;
  /** CSS colour of the text's shadow, for text that needs more contrast. */
  shadow?: string;
  /** CSS font family. */
  font: string;
  fontWeight?: string;
  /** Percentage of the book's height. */
  fontSize: number;
  /** Where the text starts, as a percentage of the height from the top. */
  start: number;
};

export type Book = {
  title: string;
  /** Page that the book opens, in a new tab. */
  link: string;
  /** URL of the cover image. */
  cover: string;
  size: BookSize;
  spine: Spine;
};

export type Shelf = {
  /** Title on the front edge of the board. */
  label: string;
  /** CSS colour of the title and of the light around the board. */
  glow?: string;
  books: Book[];
};
