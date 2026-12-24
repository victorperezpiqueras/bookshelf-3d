type Options = {
  className?: string;
  /** Inline styles, including custom properties. */
  style?: Record<string, string>;
};

/** Creates an element with its styles and children. */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  { className = "", style = {} }: Options = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  for (const [name, value] of Object.entries(style)) {
    element.style.setProperty(name, value);
  }
  element.append(...children);
  return element;
}
