import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Book } from "../src/index";
import { shelves } from "../demo/shelves";

const books = shelves.flatMap((shelf) => shelf.books);
const cooking = shelves[0].books[0];
const astronomy = shelves[1].books[0];

const shelf = (page: Page, label: string) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: label }) });

/** Taps or clicks a link and checks that its address opens in a new tab. */
async function expectNewTab(page: Page, link: Locator, url: string) {
  const popup = page.waitForEvent("popup");
  if (test.info().project.use.hasTouch) await link.tap();
  else await link.click();
  await expect(await popup).toHaveURL(url);
}

// No test may reach a real site.
test.beforeEach(async ({ context }) => {
  await context.route("https://example.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "" }),
  );
});

/** How the 3D volume that holds a book's link is turned. */
const turn = (link: Locator) =>
  link.evaluate((el) => getComputedStyle(el.querySelector(".book")!).transform);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link")).toHaveCount(books.length);
});

test("the shelves and their books keep their order", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(
    shelves.map(({ label }) => label),
  );

  for (const { label, books } of shelves) {
    await expect(shelf(page, label).getByRole("link")).toHaveText(
      books.map((book) => book.spine.text),
    );
  }
});

test("a click opens a book in a new tab", async ({ page, isMobile }) => {
  test.skip(isMobile, "On touch, the first tap shows the cover");
  const { title, link } = cooking;

  await expectNewTab(page, page.getByRole("link", { name: title }), link);
});

test("the first tap shows the cover and the second opens the book", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Tapping needs a touch screen");
  const { title, link } = astronomy;
  const book = page.getByRole("link", { name: title });
  const resting = await turn(book);

  await book.tap();

  await expect.poll(() => turn(book)).not.toBe(resting);
  expect(page.context().pages()).toHaveLength(1);

  await expectNewTab(page, book.locator(".book__cover"), link);
});

test("tapping elsewhere closes the open book", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Tapping needs a touch screen");
  const first = page.getByRole("link", { name: astronomy.title });
  const second = page.getByRole("link", {
    name: cooking.title,
  });
  const firstResting = await turn(first);
  const secondResting = await turn(second);

  await first.tap();
  await expect.poll(() => turn(first)).not.toBe(firstResting);

  await second.tap();
  await expect.poll(() => turn(first)).toBe(firstResting);
  await expect.poll(() => turn(second)).not.toBe(secondResting);

  await page.getByRole("heading", { level: 1 }).tap();
  await expect.poll(() => turn(second)).toBe(secondResting);
  expect(page.context().pages()).toHaveLength(1);
});

test("a mouse on a touch screen turns a book and opens it with one click", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Covers a mouse attached to a touch device");
  const { title, link } = cooking;
  const book = page.getByRole("link", { name: title });
  const resting = await turn(book);

  await book.hover();
  await expect.poll(() => turn(book)).not.toBe(resting);

  const popup = page.waitForEvent("popup");
  await book.click();
  await expect(await popup).toHaveURL(new URL(link).href);
});

test("the keyboard turns a book on focus and opens it with Enter", async ({
  page,
}) => {
  const { title, link } = cooking;
  const book = page.getByRole("link", { name: title });
  const resting = await turn(book);

  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(book).toBeFocused({ timeout: 100 });
  }).toPass();
  await expect.poll(() => turn(book)).not.toBe(resting);

  const popup = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  await expect(await popup).toHaveURL(new URL(link).href);
});

test("hovering a book turns it", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones have no hover");
  const book = page.getByRole("link", { name: astronomy.title });
  const resting = await turn(book);

  await book.hover();

  await expect.poll(() => turn(book)).not.toBe(resting);
});

test("the title of a shelf is on its board", async ({ page }) => {
  for (const { label } of shelves) {
    const section = shelf(page, label);
    const title = (await section.getByRole("heading").boundingBox())!;
    const board = (await section.locator(".shelf__plank-front").boundingBox())!;
    expect(title.x).toBeGreaterThanOrEqual(board.x);
    expect(title.y).toBeGreaterThanOrEqual(board.y);
    expect(title.x + title.width).toBeLessThanOrEqual(board.x + board.width);
    expect(title.y + title.height).toBeLessThanOrEqual(board.y + board.height);
  }
});

test("the board of a shelf with one thin book fits its title", async ({
  page,
}) => {
  const label = "Books in progress";
  await page.evaluate((label) => {
    const element = document.querySelector("book-shelf")!;
    const [first, ...others] = element.shelves;
    const [book] = first.books;
    const thinBook = { ...book, size: { ...book.size, thicknessMm: 8 } };
    element.shelves = [{ ...first, label, books: [thinBook] }, ...others];
  }, label);

  const [title, front, top, side] = await shelf(page, label).evaluate((el) =>
    ["label", "plank-front", "plank-top", "plank-side"].map((part) => {
      const { left, right } = el
        .querySelector(`.shelf__${part}`)!
        .getBoundingClientRect();
      return { left, right };
    }),
  );
  expect(title.left).toBeGreaterThan(front.left);
  expect(title.right).toBeLessThan(front.right);
  // The other faces follow the front edge.
  expect(top.left).toBeCloseTo(front.left, 0);
  expect(side.left).toBeCloseTo(front.right, 0);
  expect(side.right).toBeCloseTo(top.right, 0);
});

test("nothing cuts off the glow of a board", async ({ page }) => {
  for (const { label } of shelves) {
    const clippedBy = await shelf(page, label)
      .locator(".shelf__plank-front")
      .evaluate((front) => {
        const hostOf = (el: Element) => {
          const root = el.getRootNode();
          return root instanceof ShadowRoot ? (root.host as HTMLElement) : null;
        };
        const clipping: string[] = [];
        for (
          let el = front.parentElement;
          el && el !== document.body;
          el = el.parentElement ?? hostOf(el)
        ) {
          if (getComputedStyle(el).overflow !== "visible") {
            clipping.push(el.className);
          }
        }
        return clipping;
      });
    expect(clippedBy).toEqual([]);
  }
});

test("the faces of a board meet at its edges", async ({ page }) => {
  for (const { label } of shelves) {
    const [front, top, side] = await shelf(page, label).evaluate((el) =>
      ["front", "top", "side"].map((face) => {
        const { x, y, width, height } = el
          .querySelector(`.shelf__plank-${face}`)!
          .getBoundingClientRect();
        return { x, y, width, height };
      }),
    );
    expect(top.x).toBeCloseTo(front.x, 0);
    expect(top.y + top.height).toBeCloseTo(front.y, 0);
    expect(side.x).toBeCloseTo(front.x + front.width, 0);
    expect(side.y + side.height).toBeCloseTo(front.y + front.height, 0);
    // The far corner of the board belongs to both the top and the side.
    expect(side.x + side.width).toBeCloseTo(top.x + top.width, 0);
    expect(side.y).toBeCloseTo(top.y, 0);
  }
});

test("the front edge of the board is horizontal", async ({ page }) => {
  for (const { label } of shelves) {
    const front = shelf(page, label).locator(".shelf__plank-front");
    // The box around a sloping edge is taller than the edge itself.
    const { drawn, flat } = await front.evaluate((el: HTMLElement) => {
      const { width, height } = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        drawn: height / width,
        flat: parseFloat(style.height) / parseFloat(style.width),
      };
    });
    expect(drawn).toBeCloseTo(flat, 3);
  }
});

for (const { label, books } of shelves) {
  test(`moving the mouse along the ${label} shelf opens every book in turn`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Phones have no hover");

    const titles = books.map((book) => book.title);
    const links = shelf(page, label).getByRole("link");
    await links.first().scrollIntoViewIfNeeded();
    const { x, y, height } = (await links.first().boundingBox())!;
    const last = (await links.last().boundingBox())!;
    const end = last.x + last.width;
    const openBook = page.getByRole("link").filter({
      has: page.locator(".book--open"),
    });

    const sweep = async (from: number, to: number) => {
      const opened: string[] = [];
      // Small enough to land in the area of the thinnest book.
      const step = Math.sign(to - from) * 4;
      for (let at = from; (to - at) * step > 0; at += step) {
        await page.mouse.move(at, y + height / 2);
        await expect(openBook).toHaveCount(1);
        const title = (await openBook.getAttribute("aria-label"))!;
        if (opened.at(-1) !== title) opened.push(title);
      }
      return opened;
    };

    expect(await sweep(x + 1, end - 1)).toEqual(titles);
    expect(await sweep(end - 1, x + 1)).toEqual([...titles].reverse());
  });
}

test("a click opens the page of the open book, even under another cover", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Phones have no hover");
  const [first, second] = shelves[1].books;
  const firstLink = page.getByRole("link", { name: first.title });
  const secondLink = page.getByRole("link", { name: second.title });
  const resting = await turn(firstLink);

  await firstLink.hover();
  await expect.poll(() => turn(firstLink)).not.toBe(resting);
  await secondLink.hover();

  const popup = page.waitForEvent("popup");
  await page.mouse.down();
  await page.mouse.up();
  await expect(await popup).toHaveURL(new URL(second.link).href);
});

/** Sets attributes of the element, as the page that uses it would. */
const configure = (page: Page, attributes: Record<string, number | string>) =>
  page.locator("book-shelf").evaluate((element, attributes) => {
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, `${value}`);
    }
  }, attributes);

/** Middle of the top and bottom edges of a spine, as drawn on screen. */
const spineEnds = (link: Locator) =>
  link.locator(".book__spine").evaluate((spine: HTMLElement) => {
    // Zero-size markers, because a leaning spine's own box is wider than it.
    const at = (top: string) => {
      const marker = document.createElement("span");
      marker.style.cssText = `position: absolute; left: 50%; top: ${top}`;
      spine.append(marker);
      const { x, y } = marker.getBoundingClientRect();
      marker.remove();
      return { x, y };
    };
    return { top: at("0%"), bottom: at("100%") };
  });

/** Checks the angle at which every closed book leans to the left. */
async function expectLean(page: Page, degrees: number) {
  for (const { title } of books) {
    const { top, bottom } = await spineEnds(
      page.getByRole("link", { name: title }),
    );
    const lean = Math.atan2(bottom.x - top.x, bottom.y - top.y);
    expect((lean * 180) / Math.PI, title).toBeCloseTo(degrees, 0);
  }
}

test("every book leans to the left at the same angle", async ({ page }) => {
  await expectLean(page, 15);
});

for (const lean of [0, 15, 30]) {
  test(`the area of a book follows a spine that leans ${lean} degrees`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await configure(page, { lean });
    await expectLean(page, lean);

    for (const { title } of books) {
      const link = page.getByRole("link", { name: title });
      await link.scrollIntoViewIfNeeded();
      const { top, bottom } = await spineEnds(link);
      for (const along of [0.05, 0.5, 0.95]) {
        const hit = await link.evaluate(
          (el, [x, y]) =>
            (el.getRootNode() as ShadowRoot)
              .elementFromPoint(x, y)
              ?.closest("a")
              ?.getAttribute("aria-label"),
          [
            top.x + (bottom.x - top.x) * along,
            top.y + (bottom.y - top.y) * along,
          ],
        );
        expect(hit, `${title} at ${along}`).toBe(title);
      }
    }
  });
}

test("an invalid angle falls back to the default, and a large one is limited", async ({
  page,
}) => {
  await configure(page, { lean: "a lot" });
  await expectLean(page, 15);
  await configure(page, { lean: "" });
  await expectLean(page, 15);
  await configure(page, { lean: 90 });
  await expectLean(page, 45);
});

test("the turn lasts as long as configured", async ({ page }) => {
  const book = page.locator(".book").first();
  await expect(book).toHaveCSS("transition-duration", "1.68s");

  await configure(page, { "turn-ms": 300 });

  await expect(book).toHaveCSS("transition-duration", "0.3s");
});

/** Opens a book and measures its faces along its own, tilted, bottom edge. */
async function openPose(link: Locator) {
  if (test.info().project.use.hasTouch) await link.tap();
  else await link.hover();
  await expect(link.locator(".book--open")).toHaveCount(1);
  return link.evaluate((el) => {
    const at = (face: string, left: string) => {
      const marker = document.createElement("span");
      marker.style.cssText = `position: absolute; bottom: 0; left: ${left}`;
      el.querySelector(face)!.append(marker);
      const { x, y } = marker.getBoundingClientRect();
      marker.remove();
      return { x, y };
    };
    const start = at(".book__cover", "0%");
    const end = at(".book__cover", "100%");
    const flat = parseFloat(
      getComputedStyle(el.querySelector(".book__cover")!).width,
    );
    const scale = parseFloat(
      getComputedStyle(el.closest(".shelf")!).getPropertyValue("--scale"),
    );
    return {
      lean: (Math.atan2(start.y - end.y, end.x - start.x) * 180) / Math.PI,
      coverShown: Math.hypot(end.x - start.x, end.y - start.y) / (flat * scale),
    };
  });
}

for (const { openLean, openTurn } of [
  { openLean: 4, openTurn: 90 },
  { openLean: 0, openTurn: 60 },
  { openLean: 12, openTurn: 75 },
]) {
  test(`an open book leans ${openLean} degrees and turns ${openTurn}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await configure(page, { "open-lean": openLean, "open-turn": openTurn });

    const { lean, coverShown } = await openPose(
      page.getByRole("link", { name: astronomy.title }),
    );

    expect(lean).toBeCloseTo(openLean, 0);
    expect(coverShown).toBeCloseTo(Math.sin((openTurn * Math.PI) / 180), 1);
  });
}

test("every open book stays inside the page when it leans a lot", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await configure(page, { "open-lean": 20, "open-turn": 70 });

  for (const { title } of books) {
    const link = page.getByRole("link", { name: title });
    await openPose(link);
    const { left, right } = await link.evaluate((el) => {
      const boxes = [".book__spine", ".book__cover"].map((face) =>
        el.querySelector(face)!.getBoundingClientRect(),
      );
      return {
        left: Math.min(...boxes.map((box) => box.left)),
        right: Math.max(...boxes.map((box) => box.right)),
      };
    });
    expect(left, title).toBeGreaterThanOrEqual(0);
    expect(right, title).toBeLessThanOrEqual(page.viewportSize()!.width);
    if (test.info().project.use.hasTouch) {
      await page.getByRole("heading", { level: 1 }).tap();
    }
  }
});

test("a tap opens the book under the finger", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Tapping needs a touch screen");
  const openBook = page.getByRole("link").filter({
    has: page.locator(".book--open"),
  });
  const elsewhere = page.getByRole("heading", { level: 1 });

  for (const { title } of books) {
    const link = page.getByRole("link", { name: title });
    await link.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const { top, bottom } = await spineEnds(link);
    await page.touchscreen.tap((top.x + bottom.x) / 2, (top.y + bottom.y) / 2);
    await expect(openBook).toHaveAttribute("aria-label", title);

    await elsewhere.tap();
    await expect(openBook).toHaveCount(0);
  }
});

test("books keep their real relative sizes", async ({ page }) => {
  const drawnBooks = await Promise.all(
    books.map(async ({ title, size }) => {
      const link = page.getByRole("link", { name: title });
      const drawn = (face: string) =>
        link.locator(face).evaluate((el) => {
          const { width, height } = getComputedStyle(el);
          return { width: parseFloat(width), height: parseFloat(height) };
        });
      const spine = await drawn(".book__spine");
      const cover = await drawn(".book__cover");
      return { size, thickness: spine.width, cover };
    }),
  );

  const pxPerMm = drawnBooks[0].cover.height / drawnBooks[0].size.heightMm;
  for (const { size, thickness, cover } of drawnBooks) {
    expect(cover.height / size.heightMm).toBeCloseTo(pxPerMm, 2);
    expect(cover.width / size.widthMm).toBeCloseTo(pxPerMm, 2);
    expect(thickness / size.thicknessMm).toBeCloseTo(pxPerMm, 2);
  }
});

test("the title of every book fits its spine", async ({ page }) => {
  for (const { title } of books) {
    const overflow = await page
      .getByRole("link", { name: title })
      .locator(".book__spine")
      .evaluate((spine: HTMLElement) => {
        const text = spine.querySelector<HTMLElement>(".book__spine-title")!;
        return {
          across: text.offsetWidth - spine.clientWidth,
          along: text.offsetTop + text.offsetHeight - spine.clientHeight,
        };
      });
    expect(overflow.across, title).toBeLessThanOrEqual(0);
    expect(overflow.along, title).toBeLessThanOrEqual(0);
  }
});

/** Titles of the `book-visit` events, collected from outside the element. */
const visits = (page: Page) =>
  page.evaluate(() => (window as { visits?: string[] }).visits);

const recordVisits = (page: Page) =>
  page.evaluate(() => {
    const visits: string[] = [];
    Object.assign(window, { visits });
    document.body.addEventListener("book-visit", (event) =>
      visits.push((event as CustomEvent<{ book: Book }>).detail.book.title),
    );
  });

test("only the click or tap that follows the link sends an event", async ({
  page,
  isMobile,
}) => {
  await recordVisits(page);
  const link = page.getByRole("link", { name: cooking.title });

  if (isMobile) {
    await link.tap();
    expect(await visits(page)).toEqual([]);
    await expectNewTab(page, link.locator(".book__cover"), cooking.link);
  } else {
    await expectNewTab(page, link, cooking.link);
  }

  expect(await visits(page)).toEqual([cooking.title]);
});

test("setting the shelves again replaces the books", async ({ page }) => {
  await page.evaluate(() => {
    const element = document.querySelector("book-shelf")!;
    const [first] = element.shelves;
    element.shelves = [
      { ...first, books: first.books.slice(0, 1) },
      { label: "Empty", books: [] },
    ];
  });

  await expect(page.getByRole("link")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Cooking"]);
});

test("shelves set before the element is defined are displayed", async ({
  page,
}) => {
  await page.route("**/main.ts", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        const { shelves } = await import("/shelves.ts");
        document.querySelector("book-shelf").shelves = shelves;
        await import("/@fs${process.cwd()}/src/index.ts");
      `,
    }),
  );
  await page.reload();

  await expect(page.getByRole("link")).toHaveCount(books.length);
});

test("the element keeps working after it is moved in the page", async ({
  page,
  isMobile,
}) => {
  await page.evaluate(() => {
    const main = document.createElement("main");
    document.body.append(main);
    main.append(document.querySelector("book-shelf")!);
  });
  const link = page.getByRole("link", { name: cooking.title });
  await expect(page.getByRole("link")).toHaveCount(books.length);
  const resting = await turn(link);

  if (isMobile) await link.tap();
  else await link.hover();

  await expect.poll(() => turn(link)).not.toBe(resting);
});

test("every shelf fits the width when it changes", async ({ page }) => {
  for (const width of [320, 700, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement;
          return scrollWidth - clientWidth;
        }),
      )
      .toBe(0);
  }
});

test("the styles of the page don't change the books", async ({ page }) => {
  const styleOf = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => {
        const { width, height, margin, padding } = getComputedStyle(el);
        return { width, height, margin, padding };
      });
  const parts = [".book__spine", ".shelf__link", ".shelf__row"];
  const before = await Promise.all(parts.map(styleOf));

  await page.addStyleTag({
    content:
      "a, ul, li, span { box-sizing: content-box; margin: 9px; padding: 9px }",
  });

  expect(await Promise.all(parts.map(styleOf))).toEqual(before);
});
