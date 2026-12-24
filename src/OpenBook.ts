/**
 * Tracks the one open book of a bookshelf, whether a mouse, the keyboard or a
 * tap opened it.
 *
 * The pointer in use decides, not a media query: a hybrid laptop has both a
 * mouse and a touch screen. State, not `:hover` or `:focus`, decides which book
 * is open, because phones can leave both on the book when the visitor taps
 * elsewhere.
 */
export class OpenBook {
  #container: HTMLElement;
  #onVisit: (link: HTMLAnchorElement) => void;
  #usingTouch = false;
  #openLink: HTMLAnchorElement | null = null;
  /**
   * The book link exactly under the last tap or click. Chromium sends a tap to
   * the link whose box looks nearest, and it ignores that the areas are slanted,
   * so the target of a tap can be the book next to the one touched.
   */
  #pressedLink: HTMLAnchorElement | null = null;

  /**
   * @param container Holds every book link. It must be in a shadow root.
   * @param onVisit Called when a click or tap follows a book's link.
   */
  constructor(
    container: HTMLElement,
    onVisit: (link: HTMLAnchorElement) => void,
  ) {
    this.#container = container;
    this.#onVisit = onVisit;
  }

  /** Follows the pointer in the whole page, until `signal` aborts. */
  connect(signal: AbortSignal) {
    document.addEventListener("pointerover", this.#onPointerOver, { signal });
    document.addEventListener("pointerup", this.#onPointerUp, { signal });
  }

  /** Makes a link open its book. */
  attach(link: HTMLAnchorElement) {
    // Touch opens books on click: a finger that scrolls also enters them.
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") this.#open(link);
    });
    link.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch") this.#close(link);
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) this.#open(link);
    });
    link.addEventListener("blur", () => this.#close(link));
    link.addEventListener("click", (event) => this.#onClick(event, link));
  }

  /** Closes the open book, if any. */
  reset() {
    this.#show(null);
    this.#pressedLink = null;
  }

  #open(link: HTMLAnchorElement) {
    this.#show(link);
  }

  /** Does nothing if another book has been opened since. */
  #close(link: HTMLAnchorElement) {
    if (this.#openLink === link) this.#show(null);
  }

  #show(link: HTMLAnchorElement | null) {
    this.#toggle(this.#openLink, false);
    this.#openLink = link;
    this.#toggle(link, true);
  }

  #toggle(link: HTMLAnchorElement | null, open: boolean) {
    link?.classList.toggle("shelf__link--open", open);
    link?.querySelector(".book")?.classList.toggle("book--open", open);
  }

  #onPointerOver = (event: PointerEvent) => {
    this.#usingTouch = event.pointerType === "touch";
    this.#container.classList.toggle("bookshelf--touch", this.#usingTouch);
  };

  // A scroll ends in `pointercancel`, so it doesn't close the open book.
  #onPointerUp = (event: PointerEvent) => {
    const root = this.#container.getRootNode() as ShadowRoot;
    const pressed = root.elementFromPoint(event.clientX, event.clientY);
    // Outside the shadow root, some browsers return an element of the page.
    this.#pressedLink = this.#container.contains(pressed)
      ? pressed!.closest<HTMLAnchorElement>(".shelf__link")
      : null;
    if (this.#pressedLink !== this.#openLink) this.#show(null);
  };

  #onClick(event: MouseEvent, link: HTMLAnchorElement) {
    // `detail` is 0 when a keyboard, not a tap, activates the link.
    const isTap = this.#usingTouch && event.detail > 0;

    // The browser chose the wrong neighbour: hand the tap to the touched book.
    if (isTap && this.#pressedLink && this.#pressedLink !== link) {
      event.preventDefault();
      this.#pressedLink.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
      );
      return;
    }

    if (isTap && this.#openLink !== link) {
      event.preventDefault();
      this.#open(link);
      return;
    }
    this.#onVisit(link);
  }
}
