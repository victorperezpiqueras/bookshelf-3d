# bookshelf-3d

A 3D bookshelf that draws books at their real relative sizes. Hovering, focusing
or tapping a book turns it to show its cover, and a click or a second tap opens
its page in a new tab.

It is a web component, `<book-shelf>`, with no dependencies, so it works with any
framework or with none.

[<img src="demo/screenshot.png" alt="Two shelves of books, with one book turned to show its cover" width="500">](https://victorperezpiqueras.github.io/#bookshelf)

See it live on [this portfolio](https://victorperezpiqueras.github.io/#bookshelf).

## Install

```bash
npm install github:victorperezpiqueras/bookshelf-3d#semver:^1.0.0
```

npm builds the library while it installs it.

## Use

Importing the package defines the element. Then set its `shelves` property:

```ts
import "bookshelf-3d";
import type { Shelf } from "bookshelf-3d";

const shelves: Shelf[] = [
  {
    label: "Software",
    glow: "#60a5fa",
    books: [
      {
        title: "A Book",
        link: "https://example.com/a-book",
        cover: "/covers/a-book.jpg",
        size: { heightMm: 235, widthMm: 178, thicknessMm: 26 },
        spine: {
          text: "A Book",
          background: "#0f766e",
          color: "white",
          font: "sans-serif",
          fontSize: 5,
          start: 10,
        },
      },
    ],
  },
];

document.querySelector("book-shelf")!.shelves = shelves;
```

`shelves` is a property, not an attribute, because it holds objects. To change
the books, set it to a new array.

### React 19

```tsx
import "bookshelf-3d";
import type {} from "bookshelf-3d/react"; // types of the JSX element

<book-shelf
  shelves={shelves}
  onbook-visit={(event) => console.log(event.detail.book.title)}
/>;
```

Keep `shelves` out of the component or in `useMemo`: a new array on every render
draws the books again. React 18 and older can't set properties on custom
elements, so set `shelves` through a ref.

### Vue

```vue
<book-shelf :shelves="shelves" @book-visit="onVisit" />
```

Set `compilerOptions.isCustomElement: (tag) => tag === "book-shelf"` in the Vue
plugin.

### Angular

```html
<book-shelf [shelves]="shelves" (book-visit)="onVisit($event)"></book-shelf>
```

Add `CUSTOM_ELEMENTS_SCHEMA` to the `schemas` of the component.

### Svelte 5

```svelte
<book-shelf {shelves} onbook-visit={onVisit}></book-shelf>
```

## Books

- `size` is the physical book in millimetres: height, cover width and thickness
  (the width of the spine, which booksellers list as the third dimension).
- `cover` is the URL of an image.
- In `spine`, `fontSize` and `start` (where the text begins, from the top) are
  percentages of the book's height. `background` is any CSS background.
  `fontWeight` and `shadow` (the colour of a text shadow) are optional.

A shelf without books is not displayed. The label of a shelf is an `h3`.

## Events

`book-visit` fires when a click, a tap or the keyboard follows the link of a
book. `event.detail.book` is the book. The first tap, which only shows the cover,
doesn't fire it. The event bubbles.

## Settings

These attributes change how the books stand and move:

| Attribute   | What it sets                                              | Default | Range     |
| ----------- | --------------------------------------------------------- | ------- | --------- |
| `lean`      | How far the closed books lean to the left, in degrees     | `15`    | 0 to 45   |
| `open-lean` | How far the open book leans to the left, in degrees       | `4`     | 0 to 45   |
| `open-turn` | How far the open book turns to show its cover, in degrees | `90`    | 0 to 90   |
| `turn-ms`   | How long a book takes to open or close, in milliseconds   | `1680`  | 0 or more |

```html
<book-shelf lean="8" open-lean="0" open-turn="70" turn-ms="600"></book-shelf>
```

At an `open-turn` of 90 the cover faces the reader. A smaller turn leaves the
spine in view, which gives the open book more depth. A value outside the range
is limited to it, and one that is not a number is ignored.

In Angular, bind them as attributes: `[attr.open-turn]="70"`. Visitors who
prefer reduced motion see no animation, whatever `turn-ms` is.

Changing an attribute draws the books again.

## Styles

The styles of the page don't reach inside the element. These custom properties
change it, and their defaults suit a dark page:

| Property                  | What it sets                                     |
| ------------------------- | ------------------------------------------------ |
| `--bookshelf-gap`         | Space between two shelves                        |
| `--bookshelf-board-front` | Background of the front edge of the boards       |
| `--bookshelf-board-top`   | Background of the top of the boards              |
| `--bookshelf-board-side`  | Background of the side of the boards             |
| `--bookshelf-focus`       | Colour of the outline of a keyboard-focused book |

The colour of the label and of the light around a board is the `glow` of its
shelf. It accepts `var(--…)`.

## Develop

```bash
npm install
npm run dev     # demo page
npm test        # browser tests, on the demo page
```

The tests need Chromium: `npx playwright install chromium`.
