import bookStyles from "./book.css?inline";
import bookshelfStyles from "./bookshelf.css?inline";
import { createElement } from "./createElement";
import { OpenBook } from "./OpenBook";
import { renderBook } from "./renderBook";
import { readSetting, SETTING_NAMES } from "./settings";
import { measureScene, type ShelfScene } from "./shelfGeometry";
import type { Book, Shelf } from "./types";

export type BookVisitEvent = CustomEvent<{ book: Book }>;

/** Lets the module be imported on a server, where there are no elements. */
const BaseElement = (globalThis.HTMLElement ??
  class {}) as typeof globalThis.HTMLElement;

let styleSheet: CSSStyleSheet | undefined;

/** One style sheet, shared by every bookshelf in the page. */
function sharedStyleSheet() {
  if (!styleSheet) {
    styleSheet = new CSSStyleSheet();
    styleSheet.replaceSync(bookStyles + bookshelfStyles);
  }
  return styleSheet;
}

/**
 * The 3D bookshelf, `<book-shelf>`.
 *
 * Each shelf is a scene at its natural size, and *one* uniform scale — derived
 * from the widest shelf and the element's measured width — is applied to all of
 * them. That keeps every book's real-life proportions intact and keeps a thin
 * book on one shelf the same size as a thin book on another, whatever the
 * viewport. All the shelves share a left edge so they read as one bookcase.
 *
 * Fires `book-visit` when a click or tap follows the link of a book.
 */
export class BookshelfElement extends BaseElement {
  static observedAttributes: string[] = SETTING_NAMES;

  #shelves: Shelf[] = [];
  #scenes: { scene: ShelfScene; element: HTMLElement }[] = [];
  #books = new WeakMap<HTMLAnchorElement, Book>();
  #container = createElement("div", { className: "bookshelf" });
  #openBook = new OpenBook(this.#container, (link) => this.#visit(link));
  #disconnection = new AbortController();

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [sharedStyleSheet()];
    root.append(this.#container);
  }

  connectedCallback() {
    this.#adoptEarlyShelves();

    this.#disconnection = new AbortController();
    const { signal } = this.#disconnection;
    this.#openBook.connect(signal);

    const observer = new ResizeObserver(() => this.#fit());
    observer.observe(this.#container);
    signal.addEventListener("abort", () => observer.disconnect());
    // The first paint is already at the right scale.
    this.#fit();
  }

  disconnectedCallback() {
    this.#disconnection.abort();
    this.#openBook.reset();
  }

  attributeChangedCallback(
    _name: string,
    previous: string | null,
    current: string | null,
  ) {
    if (previous !== current) this.#render();
  }

  /** The shelves, from top to bottom. A shelf without books is not displayed. */
  get shelves(): Shelf[] {
    return this.#shelves;
  }

  set shelves(shelves: Shelf[]) {
    this.#shelves = shelves;
    this.#render();
  }

  /**
   * Shelves set before the element was defined are a plain property that hides
   * the accessor, so they are set again through it.
   */
  #adoptEarlyShelves() {
    if (!Object.hasOwn(this, "shelves")) return;
    const { shelves } = this;
    delete (this as Partial<BookshelfElement>).shelves;
    this.shelves = shelves;
  }

  #render() {
    this.#openBook.reset();
    this.#container.style.setProperty(
      "--turn-duration",
      `${readSetting(this, "turn-ms")}ms`,
    );
    const pose = {
      lean: readSetting(this, "lean"),
      openLean: readSetting(this, "open-lean"),
      openTurn: readSetting(this, "open-turn"),
    };
    this.#scenes = this.#shelves
      .filter(({ books }) => books.length > 0)
      .map((shelf) => {
        const scene = measureScene(shelf.books, pose);
        return { scene, element: this.#renderShelf(shelf, scene) };
      });
    this.#container.replaceChildren(
      ...this.#scenes.map(({ element }) =>
        createElement("section", {}, element),
      ),
    );
    this.#fit();
  }

  #renderShelf({ label, glow, books }: Shelf, scene: ShelfScene): HTMLElement {
    const plank = createElement(
      "div",
      { className: "shelf__plank" },
      createElement("div", { className: "shelf__plank-top" }),
      createElement("div", { className: "shelf__plank-side" }),
      createElement(
        "div",
        { className: "shelf__plank-front" },
        createElement("h3", { className: "shelf__label" }, label),
      ),
    );
    const row = createElement(
      "ul",
      { className: "shelf__row" },
      ...books.map((book, index) =>
        this.#renderShelfBook(book, scene.books[index]),
      ),
    );

    return createElement(
      "div",
      {
        className: "shelf",
        style: { ...scene.cssVars, "--shelf-glow": glow ?? "currentcolor" },
      },
      createElement(
        "div",
        { className: "shelf__scene" },
        createElement("div", { className: "shelf__stage" }, plank, row),
      ),
    );
  }

  /** A book on the shelf: its link, and the area that opens it. */
  #renderShelfBook(
    book: Book,
    { areaWidth, openShift, side }: ShelfScene["books"][number],
  ): HTMLElement {
    const link = createElement(
      "a",
      { className: "shelf__link" },
      renderBook(book),
    );
    link.href = book.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = book.title;
    link.ariaLabel = book.title;
    this.#books.set(link, book);
    this.#openBook.attach(link);

    return createElement(
      "li",
      {
        className: "shelf__item",
        style: {
          "--area-w": `${areaWidth}px`,
          "--open-shift": `${openShift}px`,
          "--book-side": `${side}px`,
        },
      },
      link,
    );
  }

  /** Scales every shelf to the width of the element. */
  #fit() {
    const available = this.#container.clientWidth;
    // Zero while the element is hidden or out of the page.
    if (available === 0) return;

    const widest = Math.max(1, ...this.#scenes.map(({ scene }) => scene.width));
    const scale = Math.min(1, available / widest);
    const offsetLeft = Math.max(0, (available - widest * scale) / 2);

    for (const { scene, element } of this.#scenes) {
      // The layout height is the *scaled* scene height, so shelves stack
      // naturally instead of needing negative margins.
      element.style.height = `${Math.round(scene.height * scale)}px`;
      element.style.setProperty("--scale", `${scale}`);
      element.style.setProperty("--scene-left", `${Math.round(offsetLeft)}px`);
    }
  }

  #visit(link: HTMLAnchorElement) {
    const event: BookVisitEvent = new CustomEvent("book-visit", {
      bubbles: true,
      composed: true,
      detail: { book: this.#books.get(link)! },
    });
    this.dispatchEvent(event);
  }
}
